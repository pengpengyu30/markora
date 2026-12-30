import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseReleaseTag } from './macos-release-source.mjs'

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' }).trim()
const digest = (bytes) => 'sha256:' + createHash('sha256').update(bytes).digest('hex')

export function publishRelease({ repo, tag, dir }, runGh = gh) {
  const version = parseReleaseTag(tag)
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) throw new Error('Invalid repository')
  const dmg = 'Markora-' + version + '-arm64.dmg'
  const checksum = dmg + '.sha256'
  const names = [dmg, checksum]
  if (readdirSync(dir).sort().join('\n') !== [...names].sort().join('\n')) {
    throw new Error('Expected only the versioned DMG and its SHA-256 checksum')
  }
  const local = new Map(names.map(name => [name, digest(readFileSync(join(dir, name)))]))
  const expected = local.get(dmg).slice('sha256:'.length) + '  ' + dmg
  if (readFileSync(join(dir, checksum), 'utf8').trimEnd() !== expected) {
    throw new Error('Artifact checksum mismatch')
  }

  // Listing (including drafts) avoids interpreting an ambiguous API error as
  // an absent release. Pagination also covers repos with many releases/assets.
  const list = (endpoint) => {
    const output = runGh('api', endpoint, '--paginate', '--jq',
      '.[] | {id,tag_name,draft,prerelease,immutable,name,state,digest} | @json').trim()
    return output ? output.split('\n').map(line => JSON.parse(line)) : []
  }
  const matches = list('repos/' + repo + '/releases?per_page=100').filter(release => release.tag_name === tag)
  if (matches.length > 1) throw new Error('Multiple releases found for tag ' + tag)
  const release = matches[0]
  const prerelease = version.includes('-')
  const paths = names.map(name => resolve(dir, name))
  if (!release) {
    runGh('release', 'create', tag, '--repo', repo, '--verify-tag',
      ...(prerelease ? ['--prerelease'] : []),
      '--title', 'Markora ' + tag, '--generate-notes',
      '--notes', 'Native Apple Silicon DMG; ad-hoc signed, not Apple notarized. Verify the SHA-256 checksum before installing.',
      '--', ...paths)
    console.log('Created release ' + tag)
    return
  }

  if (release.draft || release.prerelease !== prerelease) {
    throw new Error('Existing release has an unexpected draft or pre-release status; review it manually')
  }
  const assets = list('repos/' + repo + '/releases/' + release.id + '/assets?per_page=100')
  const missing = []
  // Check the entire asset set before writing anything. Never overwrite an
  // existing name, including when the API cannot confirm a digest.
  for (const name of names) {
    const matching = assets.filter(asset => asset.name === name)
    if (!matching.length) {
      missing.push(resolve(dir, name))
      continue
    }
    if (matching.length !== 1 || matching[0].state !== 'uploaded' || matching[0].digest !== local.get(name)) {
      throw new Error('Refusing conflicting asset: ' + name + ' (digest or state differs or is unavailable)')
    }
  }
  if (!missing.length) {
    console.log('Release ' + tag + ' already has identical assets')
    return
  }
  if (release.immutable) throw new Error('Existing release is immutable; cannot attach missing assets')

  // Do not modify release notes, channel, title, or existing attachments.
  runGh('release', 'upload', tag, '--repo', repo, '--', ...missing)
  console.log('Attached missing assets to release ' + tag)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  publishRelease({
    repo: process.env.GITHUB_REPOSITORY,
    tag: process.env.TAG,
    dir: process.argv[2] ?? 'artifacts',
  })
}
