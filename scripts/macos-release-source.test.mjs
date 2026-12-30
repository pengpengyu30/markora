import assert from 'node:assert/strict'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { resolveReleaseSource } from './macos-release-source.mjs'

test('only develop sources can be selected for ARM64 packaging', () => {
  const dir = mkdtempSync(join(tmpdir(), 'markora-release-'))
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  try {
    git('init', '-b', 'develop')
    git('config', 'user.name', 'Test')
    git('config', 'user.email', 'test@example.invalid')
    git('commit', '--allow-empty', '-m', 'develop release')
    const tagged = git('rev-parse', 'HEAD')
    git('tag', '-a', 'v2026-12-30', '-m', 'release')
    git('commit', '--allow-empty', '-m', 'new develop commit')
    const head = git('rev-parse', 'HEAD')
    git('update-ref', 'refs/remotes/origin/develop', head)
    git('switch', '-c', 'main', tagged)
    git('commit', '--allow-empty', '-m', 'upstream only')
    const main = git('rev-parse', 'HEAD')
    git('tag', 'v2026-12-29')
    git('tag', 'v2027-01-01', tagged)
    const manual = { event: 'workflow_dispatch', ref: 'refs/heads/develop', sha: head, today: '2026-12-30' }
    const push = { event: 'push', ref: 'refs/tags/v2026-12-30', sha: tagged, today: manual.today }
    assert.deepEqual(resolveReleaseSource(manual, git), { commit: head, tag: '', version: '' })
    assert.deepEqual(resolveReleaseSource({ ...manual, requestedTag: 'v2026-12-30' }, git), { commit: tagged, tag: 'v2026-12-30', version: '2026.12.30' })
    assert.equal(resolveReleaseSource(push, git).commit, tagged)
    assert.throws(() => resolveReleaseSource({ ...manual, ref: 'refs/heads/main' }, git), /Only develop/)
    assert.throws(() => resolveReleaseSource({ ...manual, sha: main }, git))
    assert.throws(() => resolveReleaseSource({ ...manual, requestedTag: 'v2026-12-29' }, git))
    assert.throws(() => resolveReleaseSource({ ...push, ref: 'refs/tags/v2026-12-29', sha: main }, git))
    assert.throws(() => resolveReleaseSource({ ...push, sha: head }, git), /no longer points/)
    assert.throws(() => resolveReleaseSource({ ...manual, requestedTag: 'v2027-01-01' }, git), /cannot be later/)
    assert.throws(() => resolveReleaseSource({ ...manual, requestedTag: 'v1.2.3' }, git), /Expected stable tag/)
    assert.throws(() => resolveReleaseSource({ ...manual, requestedTag: 'v2026-02-30' }, git), /Invalid calendar/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
