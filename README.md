# Markora

> A local Markdown notebook. Plain files, no account, no telemetry.

Markora is an open-source notebook for people who want a calm, file-first way to organize and work
with their notes. Your content stays in ordinary Markdown and related files on disk. Folders become
Projects, while rich editing, raw text editing, navigation, search, tags, and media previews make
those files comfortable to use every day.

Markora is an independent open-source project based on the AGPL-licensed codebase of
[Tolaria](https://github.com/refactoringhq/tolaria). It has its own product direction, design
principles, and development process, and is not affiliated with or endorsed by the original
project or its maintainers.

<p align="center">
  <img src="docs/assets/markora-overview.png" alt="Markora desktop app with a local Markdown notebook" width="1200">
</p>

## Why Markora

- **Plain files you own.** Notes remain portable Markdown files instead of being locked in a hosted
  database.
- **Local by default.** No account is required, and Markora includes no telemetry.
- **A focused workspace.** Projects, folders, tabs, links, search, and tags support everyday note
  work without turning the notebook into an administrative system.
- **Safe local recovery.** Managed Projects can use invisible local Git snapshots to preserve a
  recoverable local history while keeping the workflow file-first.

## Features

- Markdown notes and folders backed by the filesystem;
- rich BlockNote editing and raw Markdown/text editing;
- tabs, wikilinks, backlinks, code blocks, tables, math, Mermaid, callouts, and images;
- tags stored in note frontmatter and filterable from the sidebar;
- multiple registered Projects with a single-Project view when preferred;
- Quick Open (`Cmd+O`), the command palette (`Cmd+K`), and full-text search (`Cmd+Shift+F`);
- local Git snapshots and a `Restore Deleted Note…` recovery command;
- PDF, image, audio, and video previews with safe external-open fallbacks;
- durable tldraw whiteboards embedded in notes.

## Data and privacy

The filesystem is the source of truth. Projects are folders, and notes are Markdown files. Existing
YAML frontmatter is preserved; the metadata UI owns only the `tags` key. Tags are lowercased and
accept letters, digits, and hyphens, with a maximum length of 15 characters.

Only installation-local preferences and the registered Project list live outside Project files.
The local Git layer is path-scoped and used for recovery snapshots only; the filesystem remains
authoritative.

## Install on Apple Silicon

Download the versioned `Markora-*-arm64.dmg` and matching `.sha256` from
[GitHub Releases](https://github.com/pengpengyu30/markora/releases). In the download directory, run
`shasum -a 256 -c Markora-<version>-arm64.dmg.sha256` (substitute the actual filename).
Open the verified DMG and drag Markora to Applications. Node.js, pnpm, and Rust are not needed for
installation. The app is ad-hoc signed, not notarized by Apple. If macOS blocks the first launch,
verify the download and follow Apple's [Open Anyway instructions](https://support.apple.com/en-us/102445)
in System Settings > Privacy & Security if you trust the app. Do not disable Gatekeeper or SIP.
A managed Mac may prohibit this exception.

## Development requirements

- Node.js 20 or newer;
- pnpm 10;
- Rust stable and the Tauri prerequisites;
- an Apple Silicon Mac for the included ARM64 build helpers.

## Build from source

For development, build Markora locally from source.

```bash
git clone https://github.com/pengpengyu30/markora.git
cd markora
pnpm install
pnpm tauri dev
```

For renderer-only development, start the browser app with:

```bash
pnpm dev
```

The browser app is useful for renderer work. Native filesystem access, local Git snapshots, menu
shortcuts, and whiteboard behavior should be checked in the Tauri application.

## Apple Silicon build

The repository includes a local ARM64 build workflow for Apple Silicon macOS. The helper scripts
keep their toolchains and caches inside the project-local build area.

```bash
chmod +x scripts/build-macos-arm64.local scripts/run-macos-arm64.local
./scripts/build-macos-arm64.local
./scripts/run-macos-arm64.local
```

## GitHub Actions release builds

Only `develop` is eligible for packaging. In Actions, choose **Build Markora macOS ARM64**,
select `develop`, and leave `release_tag` blank to download the DMG and checksum from the run's
Artifacts section. No public Release is created in this mode.

To publish, use a SemVer tag (`vMAJOR.MINOR.PATCH`, or `vMAJOR.MINOR.PATCH-alpha.N`,
`-beta.N`, or `-rc.N`) on the intended `develop` commit. Update and commit the matching version in
`package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`/`Cargo.lock` before tagging.
Pre-release tags publish as GitHub pre-releases. For the first stable release:

```bash
git switch develop
git pull --ff-only origin develop
git tag -a v0.1.0 -m 'Markora release'
git push origin v0.1.0
```

Alternatively, manually dispatch the workflow from `develop` with an existing valid `release_tag`.
The workflow verifies the tag is in `develop` history and builds its exact commit. A successful
build publishes the DMG and checksum to GitHub Releases. Existing releases retain their notes and
metadata: missing assets are attached, identical assets are skipped, and conflicting or unverifiable
assets are rejected without overwriting. Existing drafts or mismatched release channels require
manual review. After a workflow fix, dispatch from `develop` with the existing tag instead of
rerunning an old workflow revision. `main` and the upstream sync workflow are not involved.

## Validation

Run the standard checks from the repository root:

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm test
cargo test --manifest-path src-tauri/Cargo.toml
pnpm build
pnpm playwright:smoke
```

The smoke suite covers core Project, note, search, tags, wikilink, and editor flows. Native QA
should additionally cover Project restart persistence, settings persistence, local Git recovery,
media previews, menus, and whiteboard reopen behavior.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — runtime composition, data flow, Project graph, and native
  boundaries;
- [Abstractions](docs/ABSTRACTIONS.md) — types, hooks, commands, invariants, and test ownership;
- [Getting started](docs/GETTING-STARTED.md) — repository orientation and development notes;
- [Architecture Decision Records](docs/adr/README.md) — durable technical decisions;
- [Refactor plan](docs/refactor/README.md) — implementation phases and acceptance records.

## Project principles

Keep notes portable, keep filesystem writes path-validated, preserve unknown frontmatter, and add
tests before changing behavior. Prefer small, understandable boundaries over feature accumulation.

## License

Markora is licensed under the GNU Affero General Public License, version 3 or later. See
[LICENSE](LICENSE) and [NOTICE](NOTICE) for license, attribution, and modification details.
