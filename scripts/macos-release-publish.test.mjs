import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { test } from 'node:test'
import { publishRelease } from './macos-release-publish.mjs'

const repo = 'pengpengyu30/markora'
const tag = 'v0.1.0'
const name = 'Markora-0.1.0-arm64.dmg'
const checksum = name + '.sha256'
const hash = (bytes) => 'sha256:' + createHash('sha256').update(bytes).digest('hex')

function fixture(fn, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'markora-publish-'))
  try {
    writeFileSync(join(dir, name), 'DMG bytes')
    writeFileSync(join(dir, checksum), hash(readFileSync(join(dir, name))).slice(7) + '  ' + name + '\n')
    const asset = (file) => ({ name: file, state: 'uploaded', digest: hash(readFileSync(join(dir, file))) })
    const calls = []
    const release = { id: 42, tag_name: tag, draft: false, prerelease: false, immutable: false, ...options.release }
    const assets = (options.assets ?? []).map(x => typeof x === 'string' ? asset(x) : x)
    function gh(...args) {
      calls.push(args)
      if (args[0] === 'api') {
        if (options.apiFailure) throw new Error('HTTP 403')
        assert(args.includes('--paginate') && args.includes('--jq'))
        if (args[1].includes('/assets?')) return assets.map(x => JSON.stringify(x)).join('\n')
        return options.absent ? '' : JSON.stringify(release)
      }
      if (args[0] === 'release' && args[1] === 'upload') {
        assert(!args.includes('--clobber'))
        return ''
      }
      if (args[0] === 'release' && args[1] === 'create') return ''
      throw new Error('Unexpected command: ' + args.join(' '))
    }
    const mutations = () => calls.filter(args => args[0] === 'release')
    const run = () => publishRelease({ repo, tag, dir }, gh)
    fn({ run, mutations, dir, asset })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('existing empty release receives both assets without editing its notes', () => fixture(({ run, mutations }) => {
  run()
  assert.equal(mutations().length, 1)
  assert.deepEqual(mutations()[0].slice(0, 3), ['release', 'upload', tag])
  assert.deepEqual(mutations()[0].slice(-2).map(path => basename(path)), [name, checksum])
}))

test('first publish creates release with both assets', () => fixture(({ run, mutations }) => {
  run()
  assert.deepEqual(mutations()[0].slice(0, 3), ['release', 'create', tag])
  assert(mutations()[0].includes('--verify-tag'))
}, { absent: true }))

test('identical existing assets make retry a no-op', () => fixture(({ run, mutations }) => {
  run()
  assert.equal(mutations().length, 0)
}, { assets: [name, checksum] }))

test('partial publish resumes uploading only the missing asset', () => fixture(({ run, mutations }) => {
  run()
  assert.deepEqual(mutations()[0].slice(-1).map(path => basename(path)), [checksum])
}, { assets: [name] }))

test('preflight blocks any mutation if a same-name asset differs', () => fixture(({ run, mutations }) => {
  assert.throws(run, /conflicting asset/)
  assert.equal(mutations().length, 0)
}, { assets: [{ name: checksum, state: 'uploaded', digest: 'sha256:' + '1'.repeat(64) }] }))

test('missing server digest is not treated as a match', () => fixture(({ run, mutations }) => {
  assert.throws(run, /conflicting asset/)
  assert.equal(mutations().length, 0)
}, { assets: [{ name, state: 'uploaded', digest: null }] }))

test('API failure does not fall back to creating a new release', () => fixture(({ run, mutations }) => {
  assert.throws(run, /HTTP 403/)
  assert.equal(mutations().length, 0)
}, { apiFailure: true }))

test('invalid artifact checksum cannot be published', () => fixture(({ run, mutations, dir }) => {
  writeFileSync(join(dir, name), 'changed')
  assert.throws(run, /checksum mismatch/)
  assert.equal(mutations().length, 0)
}))

test('draft, mismatched channel and immutable releases are not silently changed', () => {
  for (const release of [{ draft: true }, { prerelease: true }, { immutable: true }]) {
    fixture(({ run, mutations }) => {
      assert.throws(run, /release/)
      assert.equal(mutations().length, 0)
    }, { release })
  }
})
