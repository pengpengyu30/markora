import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()

export function parseReleaseTag(tag) {
  if (!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:alpha|beta|rc)\.[1-9]\d*)?$/.test(tag)) {
    throw new Error('Expected vMAJOR.MINOR.PATCH or vMAJOR.MINOR.PATCH-(alpha|beta|rc).N')
  }
  return tag.slice(1)
}

export function resolveReleaseSource({ event, ref, sha, requestedTag = '' }, runGit = git) {
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('Invalid event commit SHA')
  let tag = ''
  if (event === 'workflow_dispatch' && ref === 'refs/heads/develop') {
    tag = requestedTag
  } else if (event === 'push' && ref.startsWith('refs/tags/')) {
    tag = ref.slice('refs/tags/'.length)
    if (!tag) throw new Error('Missing release tag')
  } else {
    throw new Error('Only develop manual runs and version tag pushes are supported')
  }

  const version = tag ? parseReleaseTag(tag) : ''

  const commit = runGit('rev-parse', '--verify', tag ? 'refs/tags/' + tag + '^{commit}' : sha + '^{commit}')
  if (event === 'push' && commit !== runGit('rev-parse', '--verify', sha + '^{commit}')) {
    throw new Error('Release tag no longer points at the event commit')
  }
  runGit('merge-base', '--is-ancestor', commit, 'refs/remotes/origin/develop')
  return { commit, tag, version }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = resolveReleaseSource({
    event: process.env.GITHUB_EVENT_NAME,
    ref: process.env.GITHUB_REF,
    sha: process.env.GITHUB_SHA,
    requestedTag: process.env.REQUESTED_TAG ?? '',
  })
  for (const [key, value] of Object.entries(result)) console.log(key + '=' + value)
}
