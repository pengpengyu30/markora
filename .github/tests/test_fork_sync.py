"""Exercise the exact fork-sync workflow in disposable, local Git repositories."""

import pathlib
import subprocess
import tempfile
import textwrap
import unittest


WORKFLOW = pathlib.Path(__file__).resolve().parents[1] / "workflows/fork-sync.yml"
UPSTREAM_URL = "https://github.com/refactoringhq/tolaria.git"


def workflow_script():
    block = WORKFLOW.read_text().split(
        "      - name: Merge upstream main\n        run: |\n", 1
    )[1]
    lines = []
    for line in block.splitlines():
        if line.strip() and not line.startswith("          "):
            break
        lines.append(line)
    return textwrap.dedent("\n".join(lines))


def git(repo, *args):
    return subprocess.run(
        ["git", "-C", str(repo), *args],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()


def write(repo, path, content):
    target = repo / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content + "\n")


class ForkSyncTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = pathlib.Path(temp.name)
        self.upstream = root / "upstream"
        self.origin = root / "origin.git"
        self.local = root / "local"
        git(root, "init", "-b", "main", str(self.upstream))
        self.configure(self.upstream)
        write(self.upstream, ".github/workflows/ci.yml", "upstream CI v1")
        write(self.upstream, "app.txt", "base app")
        git(self.upstream, "add", ".")
        git(self.upstream, "commit", "-m", "base")
        git(root, "clone", "--bare", str(self.upstream), str(self.origin))
        git(root, "clone", str(self.origin), str(self.local))
        self.configure(self.local)

        git(self.local, "rm", ".github/workflows/ci.yml")
        write(self.local, ".github/workflows/fork-sync.yml", "local sync workflow")
        git(self.local, "add", ".")
        git(self.local, "commit", "-m", "keep local workflows")
        git(self.local, "push", "origin", "main")
        self.original = git(self.origin, "rev-parse", "main")
        self.workflows = git(self.origin, "rev-parse", "main:.github/workflows")
        git(self.local, "config", f"url.{self.upstream.as_uri()}.insteadOf", UPSTREAM_URL)

    def configure(self, repo):
        git(repo, "config", "user.name", "Fixture")
        git(repo, "config", "user.email", "fixture@example.invalid")

    def advance_upstream(self, changes):
        for path, content in changes.items():
            write(self.upstream, path, content)
        git(self.upstream, "add", ".")
        git(self.upstream, "commit", "-m", "upstream changes")
        return git(self.upstream, "rev-parse", "HEAD")

    def run_sync(self):
        # Each Actions run starts with a fresh checkout and no upstream remote.
        if "upstream" in git(self.local, "remote").splitlines():
            git(self.local, "remote", "remove", "upstream")
        return subprocess.run(
            ["bash", "-e", "-o", "pipefail", "-c", workflow_script()],
            cwd=self.local,
            capture_output=True,
            text=True,
        )

    def assert_synchronized(self, upstream):
        tip = git(self.origin, "rev-parse", "main")
        git(self.origin, "merge-base", "--is-ancestor", upstream, tip)
        git(self.origin, "merge-base", "--is-ancestor", self.original, tip)
        self.assertEqual(git(self.origin, "rev-parse", "main:.github/workflows"), self.workflows)
        self.assertEqual(git(self.origin, "rev-list", "--count", "--first-parent", f"{self.original}..{tip}"), "1")
        return tip

    def assert_success(self, result):
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_modify_delete_workflow_conflict_and_idempotency(self):
        upstream = self.advance_upstream({
            ".github/workflows/ci.yml": "upstream CI v2",
            "app.txt": "upstream app",
        })
        self.assert_success(self.run_sync())
        tip = self.assert_synchronized(upstream)
        self.assertEqual(git(self.origin, "show", "main:app.txt"), "upstream app")
        self.assert_success(self.run_sync())
        self.assertEqual(git(self.origin, "rev-parse", "main"), tip)

    def test_restore_workflows_with_actual_changes(self):
        upstream = self.advance_upstream({
            ".github/workflows/new.yml": "new upstream workflow",
            "app.txt": "upstream app",
        })
        self.assert_success(self.run_sync())
        self.assert_synchronized(upstream)
        self.assertEqual(git(self.origin, "show", "main:app.txt"), "upstream app")

    def test_business_content_conflict_fails_without_push(self):
        write(self.local, "app.txt", "local app")
        git(self.local, "add", "app.txt")
        git(self.local, "commit", "-m", "local change")
        git(self.local, "push", "origin", "main")
        local_tip = git(self.origin, "rev-parse", "main")
        self.advance_upstream({"app.txt": "conflicting upstream app"})
        result = self.run_sync()
        self.assertNotEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("Unresolved conflicts outside .github/workflows", result.stdout)
        self.assertEqual(git(self.origin, "rev-parse", "main"), local_tip)
        self.assertEqual(git(self.origin, "show", "main:app.txt"), "local app")

    def test_business_modify_delete_conflict_fails_without_push(self):
        git(self.local, "rm", "app.txt")
        git(self.local, "commit", "-m", "local deletion")
        git(self.local, "push", "origin", "main")
        local_tip = git(self.origin, "rev-parse", "main")
        self.advance_upstream({"app.txt": "conflicting upstream app"})
        result = self.run_sync()
        self.assertNotEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("Unresolved conflicts outside .github/workflows", result.stdout)
        self.assertEqual(git(self.origin, "rev-parse", "main"), local_tip)

    def test_push_failure_is_reported(self):
        hook = self.origin / "hooks/pre-receive"
        hook.write_text("#!/bin/sh\nexit 1\n")
        hook.chmod(0o755)
        self.advance_upstream({"app.txt": "upstream app"})
        result = self.run_sync()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("hook declined", result.stderr)
        self.assertEqual(git(self.origin, "rev-parse", "main"), self.original)


if __name__ == "__main__":
    unittest.main()
