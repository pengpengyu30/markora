import assert from 'node:assert/strict'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseReleaseTag, resolveReleaseSource } from './macos-release-source.mjs'

test('release tags follow the supported SemVer policy', () => {
  for (const [tag, version] of [
    ['v0.1.0', '0.1.0'],
    ['v1.2.3', '1.2.3'],
    ['v0.2.0-alpha.1', '0.2.0-alpha.1'],
    ['v0.2.0-beta.2', '0.2.0-beta.2'],
    ['v0.2.0-rc.10', '0.2.0-rc.10'],
  ]) assert.equal(parseReleaseTag(tag), version)
  for (const tag of ['v2026-12-30', '0.1.0', 'v01.2.3', 'v0.1.0-rc.0', 'v0.1.0-rc.01', 'v0.1.0+build', 'v0.1', 'v0.1.0-foo.1']) {
    assert.throws(() => parseReleaseTag(tag), /Expected vMAJOR/)
  }
})

test('only develop sources can be selected for ARM64 packaging', () => {
  const dir = mkdtempSync(join(tmpdir(), 'markora-release-'))
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  try {
    git('init', '-b', 'develop')
    git('config', 'user.name', 'Test')
    git('config', 'user.email', 'test@example.invalid')
    git('commit', '--allow-empty', '-m', 'develop release')
    const tagged = git('rev-parse', 'HEAD')
    git('tag', '-a', 'v0.1.0', '-m', 'release')
    git('commit', '--allow-empty', '-m', 'new develop commit')
    const head = git('rev-parse', 'HEAD')
    git('update-ref', 'refs/remotes/origin/develop', head)
    git('switch', '-c', 'main', tagged)
    git('commit', '--allow-empty', '-m', 'upstream only')
    const main = git('rev-parse', 'HEAD')
    git('tag', 'v0.1.1')
    git('tag', 'v0.2.0-rc.1', tagged)
    const manual = { event: 'workflow_dispatch', ref: 'refs/heads/develop', sha: head }
    const push = { event: 'push', ref: 'refs/tags/v0.1.0', sha: tagged }
    assert.deepEqual(resolveReleaseSource(manual, git), { commit: head, tag: '', version: '' })
    assert.deepEqual(resolveReleaseSource({ ...manual, requestedTag: 'v0.1.0' }, git), { commit: tagged, tag: 'v0.1.0', version: '0.1.0' })
    assert.equal(resolveReleaseSource(push, git).commit, tagged)
    assert.throws(() => resolveReleaseSource({ ...manual, ref: 'refs/heads/main' }, git), /Only develop/)
    assert.throws(() => resolveReleaseSource({ ...manual, sha: main }, git))
    assert.throws(() => resolveReleaseSource({ ...manual, requestedTag: 'v0.1.1' }, git))
    assert.throws(() => resolveReleaseSource({ ...push, ref: 'refs/tags/v0.1.1', sha: main }, git))
    assert.throws(() => resolveReleaseSource({ ...push, sha: head }, git), /no longer points/)
    assert.equal(resolveReleaseSource({ ...manual, requestedTag: 'v0.2.0-rc.1' }, git).version, '0.2.0-rc.1')
    assert.throws(() => resolveReleaseSource({ ...manual, requestedTag: 'v2026-12-30' }, git), /Expected vMAJOR/)
    assert.throws(() => resolveReleaseSource({ ...manual, requestedTag: 'v9.9.9' }, git))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
