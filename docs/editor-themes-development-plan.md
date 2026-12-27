# Editor Themes Development Plan

Status: proposed implementation plan  
Audience: product engineers, designers, QA engineers, and coding agents  
Scope: app-owned editor themes for Tolaria  
Last updated: 2026-09-02

## 1. Purpose

Tolaria currently supports one editor presentation and three application appearance modes: Light, Dark, and System. This plan introduces four app-owned editor theme families while preserving the existing appearance-mode setting and projecting each selected family's semantic identity across the main application workspace.

The first release will provide:

- `Default` (`default`): the current editor appearance, preserved as the compatibility baseline;
- `Code` (`code`): a compact technical-document theme for READMEs, API documentation, architecture notes, and code-heavy writing;
- `Editorial` (`editorial`): a modern publication theme for long-form reading and writing;
- `Canvas` (`canvas`): a visual project-document theme for design specifications, research notes, inspiration collections, and proposals.

Each family must include complete Light and Dark variants. The selected application appearance mode continues to determine which variant is active. Editor theme selection remains a separate installation setting from application appearance mode; the effective family/variant also supplies the main workspace's semantic surface palette.

This document is both a delivery plan and a handoff contract. A programmer or coding agent should be able to begin any accepted phase by reading this document and the referenced architecture files, without access to the planning conversation that produced it.

## 2. Mandatory Execution Rule

Work must proceed in the phase order defined in this plan.

For every phase:

1. Confirm that all prerequisite phases have an accepted completion record.
2. Re-read the relevant current source before editing; paths below are implementation landmarks, not permission to edit blindly.
3. Follow Red, Green, Refactor, Verify for every behavior change.
4. Complete all phase acceptance criteria and required validation.
5. Add an acceptance record to the implementation tracking document or handoff report, including commands, results, manual evidence, known limitations, and changed files.
6. Stop after the phase. Do not begin the next phase until the current phase has been reviewed and explicitly accepted by the project owner or designated reviewer.

A failing acceptance item blocks progression. Do not hide a failure behind fallback behavior, weaken a test, or mark a phase complete based on implementation intent.

## 3. Required Context

Before Phase 0, read:

- `AGENTS.md`;
- `docs/ARCHITECTURE.md`;
- `docs/ABSTRACTIONS.md`;
- `docs/adr/0004-vault-vs-app-settings-storage.md`;
- `docs/adr/0081-internal-light-dark-theme-runtime.md`;
- `docs/adr/0112-system-theme-mode.md`;
- `docs/adr/0142-rich-editor-prosemirror-decoration-dependency.md`;
- `docs/adr/0037-codemirror-language-markdown-highlighting.md`;
- `docs/adr/0140-extension-based-raw-text-syntax-highlighting.md`;
- `docs/adr/0088-markdown-durable-mermaid-diagrams.md`;
- `docs/adr/0082-markdown-durable-math-notes.md`;
- `docs/adr/0160-editable-markdown-durable-callout-blocks.md`;
- `docs/adr/0116-rich-raw-transition-and-serialization-ownership.md`;
- `docs/refactor/05-m5-project-addendum.md`.

The M5 addendum is unlikely to require edits for this feature, but it remains mandatory context because `App.tsx`, Settings, and compatibility-named `Workspace` modules are shared surfaces. Do not remove or rename retained Project functionality as part of theme work.

### 3.1 Current implementation map

The implementation starts from these boundaries:

| Concern | Current owner or landmark |
|---|---|
| App Light/Dark/System normalization and local mirror | `src/lib/themeMode.ts`, `src/constants/appStorage.ts` |
| Pre-React appearance paint | `index.html`, then `src/main.tsx` |
| Settings-derived application preferences | `src/hooks/useAppPreferences.ts`, `src/hooks/useThemeMode.ts`, `src/hooks/useDocumentThemeMode.ts` |
| Typed editor theme catalog and CSS-variable bridge | `src/editorThemes/editorThemeCatalog.ts`, `src/hooks/useTheme.ts` |
| Rich editor layout and theme variables | `src/components/editor-content/EditorContentLayout.tsx`, `src/components/SingleEditorView.tsx`, `src/components/Editor.css`, `src/components/EditorTheme.css` |
| Raw editor presentation | `src/hooks/useCodeMirror.ts`, `src/extensions/markdownHighlight.ts`, `src/extensions/frontmatterHighlight.ts` |
| Rich code highlighting and line numbers | `src/components/codeBlockOptions.ts`, `src/components/codeBlockLineNumbers.ts`, `src/components/richEditorCodeBlockShortcutExtension.ts` |
| Mermaid, math, and Callout rendering | `src/components/MermaidDiagram.tsx`, `src/utils/mathMarkdown.ts`, `src/components/CalloutBlock.tsx`, `src/utils/calloutCatalog.ts` |
| Renderer settings contract | `src/types.ts`, `src/hooks/useSettings.ts` |
| Native settings contract | `src-tauri/src/settings.rs`, `src-tauri/src/commands/system.rs` |
| Browser-mode settings backend | `src/mock-tauri/mock-handlers.ts` |
| Appearance settings UI | `src/components/SettingsPanel.tsx`, `src/components/SettingsControls.tsx` |
| Command palette settings actions | `src/hooks/commands/settingsCommands.ts`, `src/hooks/commands/localizeCommands.ts`, `src/hooks/useCommandRegistry.ts`, `src/hooks/useAppCommands.ts` |
| Global and per-note width | `src/utils/noteWidth.ts`, `src/hooks/useNoteWidthMode.ts`, `src/hooks/frontmatterOps.ts` |
| Localization | `src/lib/locales/*.json`, `src/lib/i18n.ts`, `scripts/validate-locales.mjs` |

### 3.2 Known implementation risks

- `index.html` duplicates startup theme-mode normalization from TypeScript. Any new editor-theme startup mirror must have parity tests so the two implementations cannot drift.
- Editor variables are currently resolved/injected in more than one rich-editor location, while Raw mode has a separate hard-coded CodeMirror theme. Establish one effective theme owner before adding variants.
- `SingleEditorView.tsx` reaches into BlockNote/ProseMirror highlighting internals to refresh Shiki decorations. Keep this dependency behind a narrow adapter and do not spread it.
- Mermaid currently initializes globally with a fixed default theme. It will not satisfy runtime editor-theme switching without a deliberate rerender/configuration boundary.
- Rich code line-number decorations already exist. The new behavior is not to invent line numbers, but to scope their visible output to `Code` without changing document content or copy behavior.
- Font stacks mention Inter and JetBrains Mono, but the repository does not own the agreed complete font asset set. Font packaging and licensing are release requirements, not optional polish.
- `SettingsPanel` uses draft state generally, but application color mode currently applies and persists immediately. The new editor-theme cards must follow the agreed preview-until-Save behavior. Do not silently change existing Light/Dark/System behavior in this project unless separately approved and documented.
- A missing `note_width_mode` currently resolves to `normal`, and the Settings draft serializes that fallback. This must be corrected before theme-recommended width can be meaningful.

## 4. Product Requirements

Requirement IDs are stable references for tests, reviews, and handoffs.

### 4.1 Theme model

- **THM-001**: The app must expose exactly four editor theme IDs in the first release: `default`, `code`, `editorial`, and `canvas`.
- **THM-002**: Every theme must provide complete `light` and `dark` variants.
- **THM-003**: Application `theme_mode` remains `light`, `dark`, or `system`; `data-theme` remains the resolved `light` or `dark` value required by ADR-0112.
- **THM-004**: Editor theme and application appearance mode are independent settings. Changing one must not rewrite the other.
- **THM-005**: Editor theme is installation-local and global across all Projects and notes. It must not be written into Project files or Markdown frontmatter.
- **THM-006**: The first release supports app-owned built-in themes only. It must not accept arbitrary CSS, user JSON, imported themes, per-Project themes, or per-note themes.
- **THM-007**: Theme definitions use a typed, declarative, schema-versioned token contract.
- **THM-008**: All released tokens are required for every theme and both variants. A missing official-theme token must fail type checking, validation, or the build rather than silently falling back to `Default` or a component library theme.
- **THM-009**: Unknown or removed persisted IDs must resolve safely to `default`.
- **THM-010**: Official themes may receive accessibility fixes, renderer fixes, and small numerical corrections. A material change to a theme's font, density, color identity, or purpose requires a new theme ID.

### 4.2 Scope and ownership

- **THM-011**: The editor theme covers the central editor canvas from below the tab/breadcrumb region to above the status bar, including the space outside the body width. Its selected family/variant also provides the semantic palette projected onto the main workspace shell.
- **THM-012**: Sidebar, note list, tabs, status bar, Settings, independent dialogs, menus, and toolbars remain application-shell surfaces and ownership boundaries, but they consume the selected theme's narrow semantic projection for visual consistency. They must not receive the complete editor token namespaces.
- **THM-013**: Rich and Raw Markdown modes use the same editor theme family and resolved Light/Dark variant.
- **THM-014**: Theme-owned content includes typography, canvas surface, headings, lists, checkboxes, links, wikilinks, blockquotes, tables, rules, inline code, fenced code, selection, Callouts, Mermaid, KaTeX presentation, semantic document highlight colors, and content-embedded controls.
- **THM-015**: Application-owned interaction includes formatting toolbars, slash menus, link popovers, context menus, Raw search UI, keyboard focus rings, drag handles, and cross-region drag/drop feedback.
- **THM-016**: tldraw, PDF, image, audio, and video content retain their own visual models. PDF export does not consume editor themes in this release.
- **THM-017**: Theme switching changes presentation only. It must not serialize or save a note, alter Markdown bytes, change dirty state, remount the editor, clear undo history, move the caret, clear selection, or reset scroll position.
- **THM-018**: The canvas does not animate between themes. Theme card selection affordances may use existing application interaction transitions.

### 4.3 Theme identities

- **THM-019 Default**: Preserve the current editor's font stack, typography, spacing, width, and colors as closely as practical. Only necessary WCAG AA corrections are allowed. It is the visual regression baseline.
- **THM-020 Code**: Use a high-readability sans-serif body, the bundled monospace face for code, compact information density, cold neutral surfaces, clear blue accents, strong code/table/link scanning, and rich fenced-code line numbers.
- **THM-021 Editorial**: Use the bundled serif face for body text, sans-serif headings, a somewhat narrower recommended measure, relaxed line and paragraph rhythm, warm paper/light surfaces, low-glare warm-dark surfaces, and restrained burgundy accents.
- **THM-022 Canvas**: Use a sans-serif body, a wider recommended measure, stronger heading hierarchy, clear content grouping, cool-neutral light surfaces, charcoal dark surfaces, indigo primary accents, and limited purple secondary accents.
- **THM-023**: Theme display names remain English proper names. Descriptions, accessibility labels, error messages, and command search keywords are localized.

### 4.4 Typography and fonts

- **THM-024**: Bundle the necessary licensed files for Inter, Source Serif 4, and JetBrains Mono. Do not fetch fonts from a network source.
- **THM-025**: Register bundled fonts under isolated internal CSS family names such as `Tolaria Inter`, `Tolaria Source Serif`, and `Tolaria JetBrains Mono` so they do not globally replace font resolution. The application shell may consume the catalog's explicit UI-font projection role.
- **THM-026**: `Code` and `Canvas` use the internal Inter family; `Editorial` uses internal Source Serif 4 for body text and internal Inter for headings; themed code and Raw Markdown use internal JetBrains Mono.
- **THM-027**: CJK and other unsupported glyph ranges use explicit platform/system fallback stacks. The first release does not bundle full CJK font files.
- **THM-028**: Include upstream font licenses and verify that the production Vite/Tauri package loads fonts offline.

### 4.5 Syntax and complex Markdown

- **THM-029**: Each theme variant defines one semantic syntax palette used by rich fenced code and Raw Markdown as closely as the two highlighting engines permit.
- **THM-030**: Syntax roles include at least foreground, muted punctuation, comment, keyword, string, number, type/class, function, variable/property, operator, tag/attribute, invalid/error, selection, active line, and code surface/border.
- **THM-031**: `Code` displays presentational line numbers in rich fenced-code blocks only. They start at 1 for each block, number logical source lines, are `aria-hidden`, are not content-editable, do not enter Markdown or undo history, and are not copied.
- **THM-032**: Other rich editor themes hide the line-number presentation. Raw mode retains CodeMirror's native line-number behavior without duplicate theme-generated numbers.
- **THM-033**: Mermaid diagrams use theme semantic colors for diagram background, text, nodes, borders, and edges, and rerender when the effective editor theme or resolved appearance changes.
- **THM-034**: KaTeX inherits theme text color and scale without changing math source, serialization, or KaTeX's required glyph assets.
- **THM-035**: Callout families retain stable information/success/warning/error/note/quote semantics while each theme supplies accessible concrete colors.
- **THM-036**: Document highlight names such as `red`, `green`, `blue`, and `purple` remain durable semantic names. Theme switching changes their rendering but never rewrites the note.

### 4.6 Persistence, startup, and errors

- **THM-037**: Native `Settings.editor_theme` is the durable authority.
- **THM-038**: A validated localStorage mirror is a startup rendering cache only. It applies a root editor-theme attribute before React mounts to avoid a visible `Default` flash.
- **THM-039**: Once native settings load, the native value wins and corrects the local mirror. Missing, unreadable, or invalid local storage must never block startup.
- **THM-040**: A missing setting on upgrade resolves to `default` and preserves current appearance.
- **THM-041**: Command-palette changes apply optimistically. On successful native save, update the startup mirror; on failure, restore the previous theme and previous mirror value and show a localized error.
- **THM-042**: `Reset Editor Theme` resets only `editor_theme` to `default`. It does not reset appearance mode, width, language, Project state, or note content.

### 4.7 Settings and commands

- **THM-043**: Appearance contains two visibly separate controls: Application appearance (`Light / Dark / System`) and Editor theme (`Default / Code / Editorial / Canvas`).
- **THM-044**: Editor themes are selected with cards. A card shows the fixed English name, localized purpose, and a concise visual identity summary.
- **THM-045**: Selecting an editor-theme card changes only the Settings preview draft. It does not change the real editor or persist a setting until Save.
- **THM-046**: The selected card has one full preview below the card group. The preview uses the real read-only rich Markdown rendering path, a fixed English sample, a fixed 100% preview scale, and the appearance variant selected in the Settings draft.
- **THM-047**: Cancel, Escape, backdrop close, or any non-save close discards the editor-theme draft.
- **THM-048**: Saving commits the selected editor theme through the native setting path. A failed save leaves the real editor and startup mirror unchanged and displays a localized error.
- **THM-049**: The command palette provides `Editor Theme: Default`, `Editor Theme: Code`, `Editor Theme: Editorial`, `Editor Theme: Canvas`, and `Reset Editor Theme`.
- **THM-050**: Palette commands are searchable by the English name and localized purpose keywords. No status-bar or native-menu entry is required in the first release.

Note: existing Light/Dark/System controls currently apply and save immediately. This plan does not authorize changing that existing behavior. The preview-only transaction in THM-045 through THM-048 applies specifically to the new editor-theme cards. If the team later wants all Appearance controls to share one save transaction, record and approve that product change separately.

### 4.8 Width, zoom, and responsive layout

- **THM-051**: Width precedence is:

```text
explicit per-note `_width`
> explicit global `note_width_mode`
> selected theme recommended width
> application fallback width
```

- **THM-052**: Global width supports three choices: `Theme default` serializes as `null`, `Normal` as `normal`, and `Wide` as `wide`.
- **THM-053**: Existing explicit `normal` and `wide` values remain unchanged. Missing or `null` settings remain `Theme default`; saving unrelated settings must not coerce them to `normal`.
- **THM-054**: The `Default` recommended width matches the current Normal visual result.
- **THM-055**: Keep the current quick Normal/Wide per-note action. Add a menu with `Use default / Normal / Wide`. `Use default` deletes `_width` through the existing narrow frontmatter path and preserves all unknown frontmatter.
- **THM-056**: Theme changes never write or delete `_width` and never change the global width preference.
- **THM-057**: Effective type size is the theme's base typography multiplied by the existing application zoom. Theme changes do not change the saved zoom level. No editor-only zoom setting is added.
- **THM-058**: Themes share responsive safety rules: bounded heading scaling, readable body minimums, safe narrow-window padding, responsive images, and horizontal scrolling for tables and code. Wide mode still preserves narrow-window safety padding.

### 4.9 Accessibility and quality

- **THM-059**: Core text and controls meet WCAG AA in both variants. This includes body, headings, links, wikilinks, inline code, fenced code, Raw syntax roles, line numbers where visible, selection, table text, Callouts, and Mermaid labels.
- **THM-060**: Do not add a separate high-contrast theme matrix in this release.
- **THM-061**: Theme switching must not create a measurable editor-content mutation or save event.
- **THM-062**: The product release exposes all four complete themes together. No theme may ship as Beta or with element-level fallback to `Default`.

## 5. Non-Goals

The first release does not include:

- user-authored, imported, downloaded, or edited themes;
- Typora CSS compatibility;
- arbitrary CSS injection;
- per-Project or per-note theme selection;
- full application-shell themes;
- user-selectable editor accent colors or fonts;
- bundled full CJK fonts;
- an editor-only zoom preference;
- theme-specific PDF export;
- theme-driven tldraw or media recoloring;
- a status-bar theme selector;
- native menu theme commands;
- safe-start modifier-key recovery;
- theme-specific editing behaviors other than the strictly presentational `Code` line numbers.

## 6. Target Architecture

### 6.1 Preference and rendering split

```text
Settings.theme_mode = light | dark | system
        |
        v
resolved appearance = light | dark
        |
        +-------------------------+
                                  |
Settings.editor_theme             |
= default | code | editorial | canvas
        |                         |
        +------------+------------+
                     v
effective editor theme = theme family + resolved variant
                     |
        +------------+-------------+----------------+
        |                          |                |
   CSS token scope          CodeMirror adapter   renderer adapters
   rich + canvas            raw + syntax         Shiki/Mermaid/KaTeX
```

`data-theme` must remain `light` or `dark`. Use a separate validated attribute such as `data-editor-theme="code"` for editor-theme identity. Keep the complete editor variables scoped to the central editor/preview root, and use a separate explicit adapter for the small semantic application-role projection.

### 6.2 Suggested module boundaries

Exact names may change during Phase 1 design review, but keep the responsibilities distinct:

- editor theme catalog and types: stable IDs, schema version, metadata, typography, dimensions, semantic colors, syntax roles, and mode variants;
- editor theme normalization and storage mirror: no React dependency, safe for startup tests;
- effective editor theme resolver: combines persisted family with resolved application mode;
- editor theme CSS-variable bridge: produces scoped custom properties for rich and embedded content;
- application shell projection: maps the effective family/variant to semantic application roles without exposing renderer-specific token namespaces;
- CodeMirror adapter: converts semantic roles into reconfigurable CodeMirror extensions;
- Shiki adapter: maps the effective syntax palette to the highlighter and encapsulates BlockNote refresh behavior;
- Mermaid adapter: maps semantic roles to Mermaid configuration and rerender keys;
- preview fixture: fixed English Markdown content and a read-only real renderer;
- persistence coordinator: owns optimistic command changes, native save, mirror commit, and failure rollback.

Do not build a generic plugin framework in the first release. Future import support is a reason to keep the schema explicit, not a reason to implement filesystem discovery, package installation, or compatibility code now.

### 6.3 Token ownership

The schema must make ownership explicit. At minimum, define:

- metadata: schema version, stable ID, English display name, localized description key;
- typography roles: body, heading, code/raw, UI-adjacent content labels;
- dimensions: base size, line height, paragraph rhythm, heading scale/spacing, body measure, padding, list/table/code geometry;
- surfaces: canvas, code, inline code, table header, quote/Callout, selection, active line, gutter;
- text: primary, secondary, muted, heading, link, wikilink, inverse, error;
- borders and dividers;
- document accents: primary plus semantic highlight mappings;
- feedback/Callout families;
- syntax roles listed in THM-030;
- Mermaid semantic roles;
- embedded-control roles;
- behavior metadata limited to presentational capabilities, including whether rich line numbers are visible.

Application focus rings, application menus, and other shell interactions must continue to use app-level semantic tokens. The selected editor family may supply those values through the explicit projection adapter, but renderer-specific editor tokens remain out of scope.

## 7. Phase Plan

## Phase 0 - Baseline, Decision Record, and Test Fixture

### Goal

Freeze current behavior and establish the architectural contract before changing runtime code.

### Prerequisites

- None beyond the required reading.

### Work

1. Run and record the existing full validation gates before editing.
2. Capture the current `Default` editor appearance in Light and Dark mode using one representative Markdown fixture in Rich and Raw modes.
3. The fixture must include headings, paragraphs, emphasis, links, wikilinks, lists, tasks, blockquotes, all Callout families, table, rule, inline code, fenced code in at least two languages, document highlight colors, math, Mermaid, image, and mixed Latin/CJK text for internal QA. The user-visible Settings preview remains English-only.
4. Record current computed typography, body width, key colors, Raw gutter values, code block geometry, and line-number behavior as baseline assertions where practical.
5. Add a new monotonic ADR for the editor-theme family architecture. It should supplement ADR-0081 and ADR-0112 rather than edit them in place. Record:
   - editor family versus resolved appearance split;
   - app-owned typed schema;
   - global installation persistence and startup mirror;
   - rich/raw shared theme boundary;
   - exclusion of arbitrary CSS and Project/note persistence;
   - width precedence;
   - complete official-theme requirement.
6. Create a phase acceptance-record section in this document or a linked implementation log. Do not modify completed historical refactor records.

### Likely files

- new ADR under `docs/adr/`;
- a test/QA fixture under the existing test fixture conventions;
- focused baseline tests near `useTheme`, `EditorTheme.css`, CodeMirror, and code-block behavior;
- this plan only for acceptance records or discovered corrections.

### Acceptance criteria

- Baseline commands and exact results are recorded.
- The representative fixture renders in current Rich and Raw modes without changing demo-vault data.
- `Default` Light/Dark screenshots or equivalent review artifacts exist for comparison.
- The ADR is reviewed and accepted.
- No product behavior has changed.
- The owner or designated reviewer accepts Phase 0 before Phase 1 starts.

### Required validation

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm test
cargo test --manifest-path src-tauri/Cargo.toml
```

### Hold point

Stop. Do not design or implement the catalog until the ADR and baseline are accepted.

## Phase 0 Acceptance Record

### Outcome

- Added the representative Markdown fixture, its attachment, the focused fixture contract
  test, and the Rich/Raw Light/Dark baseline smoke test.
- Added ADR-0180 defining the editor-family versus resolved-appearance split, the typed
  app-owned contract, installation-local persistence boundary, shared Rich/Raw boundary,
  width precedence, and complete official-theme requirement.
- No product runtime theme behavior was changed. Phase 1 was not started.
- The required browser smoke test passed with the complete project-local Playwright runtime.
- Phase 0 is ready for owner acceptance; Phase 1 remains unstarted.

### Requirements Covered

- THM-003, THM-004, THM-005, THM-006, THM-007, THM-008, THM-009, THM-013, THM-017, THM-019,
  THM-051: architecture and baseline contract recorded; runtime implementation remains
  intentionally unavailable in Phase 0.

### Changed Files

- `docs/adr/0180-app-owned-editor-theme-families.md`: new editor-theme family architecture
  decision record.
- `docs/adr/README.md`: indexed ADR-0180 without reusing the already reserved ADR-0179 ID.
- `docs/editor-themes-development-plan.md`: this Phase 0 acceptance record.
- `src/editorThemes/phase0Baseline.test.ts`: fixture coverage contract for required Markdown
  surfaces.
- `tests/fixtures/test-vault/note/editor-themes-phase-0.md`: representative baseline note.
- `tests/fixtures/test-vault/attachments/phase-0-baseline.png`: local image fixture.
- `tests/smoke/editor-themes-phase-0-baseline.spec.ts`: Rich/Raw Light/Dark computed-style,
  content, line-number, and screenshot baseline flow.

### Tests Added or Changed

- `src/editorThemes/phase0Baseline.test.ts`: passed, 1 test.
- `tests/smoke/editor-themes-phase-0-baseline.spec.ts`: passed, 1 test; project-local Chromium
  rendered the fixture and produced all baseline artifacts.

### Commands Run

- `pnpm lint`: passed; ESLint completed with zero warnings.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm test`: passed; 339 files and 3,052 tests passed, release fixtures 5/5, product identity
  1/1.
- `cargo test --manifest-path src-tauri/Cargo.toml`: passed; 600/600.
- `pnpm build`: passed; TypeScript build and Vite production build completed, 9,321 modules
  transformed and built in 20.48s. Vite emitted existing dynamic-import and large-chunk
  warnings but no build errors.
- `pnpm exec vitest run src/editorThemes/phase0Baseline.test.ts`: passed; 1/1.
- `BASE_URL=http://127.0.0.1:5202 PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test
  --config playwright.smoke.config.ts tests/smoke/editor-themes-phase-0-baseline.spec.ts
  --project=chromium`: blocked with the default user-cache lookup because the expected
  headless-shell executable was absent from `/Users/emitor/Library/Caches/ms-playwright/`.
- `PLAYWRIGHT_BROWSERS_PATH=/Users/emitor/project/tolaria/.playwright-browsers BASE_URL=http://127.0.0.1:5202 PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test
  --config playwright.smoke.config.ts tests/smoke/editor-themes-phase-0-baseline.spec.ts
  --project=chromium`: passed; 1/1 in 4.8s.

### Manual Acceptance

- Environment: macOS local Vite preview at `http://127.0.0.1:5202/`.
- Browser runtime: existing project-local `.playwright-browsers/` with Chromium 1208 and its
  headless shell, selected only through the command-scoped `PLAYWRIGHT_BROWSERS_PATH` variable.
- Generated artifacts: `docs/editor-themes-baseline/editor-themes-phase-0-rich-light.png`,
  `editor-themes-phase-0-rich-dark.png`, `editor-themes-phase-0-raw-light.png`,
  `editor-themes-phase-0-raw-dark.png`, and `editor-themes-phase-0-observed.json`.
- Observed result: `data-theme` resolved to both `light` and `dark`; Rich remained 15px with an
  820px max width and two code blocks; presentational line markers were `aria-hidden="true"`
  and `contenteditable="false"`; Raw retained native line numbers with 63 lines in both
  variants; seven Callout blocks, five highlights, one math block, one Mermaid diagram, and one
  image rendered; the fixture remained byte-identical.
- Additional startup/build check: the local Vite service at `http://127.0.0.1:5202/` returned
  HTTP 200, and the production frontend build completed successfully. A packaged/native Tauri
  launch was not part of the Phase 0 required validation and has not been claimed here.
- Acceptance standard: the fixture must render unchanged in Rich and Raw modes in both
  appearance variants; the test must observe `data-theme` as `light`/`dark`, current Default
  typography and width, current Raw gutter/line numbers, two rich code blocks with presentational
  non-editable hidden line markers, all seven Callout families, highlights, math, Mermaid, and
  the image; the fixture file must remain byte-identical.

### Data and Compatibility

- Settings migration behavior: unchanged; no `editor_theme` setting is introduced in Phase 0.
- localStorage behavior: unchanged; no startup mirror is introduced in Phase 0.
- note/frontmatter behavior: the fixture uses existing frontmatter only; the smoke test asserts
  that rendering and Rich/Raw switching do not change the fixture bytes.
- Project behavior: the test uses a temporary copy of `tests/fixtures/test-vault`; demo vaults
  and user Projects are not modified.

### Known Limitations or Risks

- The user-level Playwright cache still contains a stale installer process and an incomplete
  browser package. Impact: commands that omit the project-local `PLAYWRIGHT_BROWSERS_PATH` may
  fail; the project rule now points all future sessions to the complete ignored local runtime.
- ADR-0179 is a pre-existing dangling index entry for a separate decision; ADR-0180 preserves
  its number and records why the theme ADR uses the next monotonic ID.

### Deviations from Plan

- Used ADR-0180 instead of ADR-0179 because `docs/adr/README.md` already reserves 0179 for
  “Writable fallback for app config”; this is recorded in ADR-0180 and does not change the
  architecture decision.
- Used the complete ignored project-local Playwright runtime instead of the incomplete user
  cache; the command-scoped path and recovery instructions are recorded in `AGENTS.md`.

### Next-Phase Preconditions

- [x] Playwright Chromium is available in the ignored project-local runtime.
- [x] The focused smoke test passes and generates the four screenshots plus observed JSON.
- [ ] The generated artifacts are reviewed and accepted by the owner against the current Default
  Light/Dark baseline.
- [ ] The ADR and this record are accepted by the owner or designated reviewer.
- [ ] Phase 1 remains unstarted until all items above are checked.

## Phase 1 - Typed Theme Catalog and Default Parity

### Goal

Replace the single untyped/static editor configuration with a validated catalog while rendering only `Default` and preserving current visuals.

### Prerequisites

- Phase 0 accepted.

### Red tests

- Catalog contains exactly the four stable IDs, but only `default` is selectable by runtime code during this phase.
- Each catalog entry requires both variants and exactly the official token shape.
- Missing tokens, duplicate IDs, wrong schema versions, and unknown IDs fail validation or normalize to `default` as appropriate.
- Flattening preserves unitless values and correctly serializes dimensions.
- `Default` resolves to the current Light/Dark values and dimensions.

### Work

1. Define `EditorThemeId`, schema version, catalog metadata, shared typography/dimension fields, Light/Dark semantic fields, syntax roles, Mermaid roles, semantic highlight colors, and the presentational line-number flag.
2. Replace the former `src/theme.json` configuration with a typed TypeScript catalog. Prefer the smallest structure that can be statically complete and runtime-validated.
3. Keep `Default` values aligned with the Phase 0 baseline. Do not redesign it.
4. Add placeholder definitions for the other three themes only if every required token is deliberate and reviewable. Do not expose unfinished themes.
5. Replace duplicate rich-editor theme resolution with one effective owner and one scoped CSS-variable injection boundary that can wrap both Rich and Raw editor surfaces later.
6. Keep application-shell tokens and compatibility aliases intact.
7. Document any temporary adapter retained for old `--editor-*` or `--colors-*` names; include a concrete removal or consolidation target rather than creating indefinite aliases.

### Likely files

- `src/editorThemes/editorThemeCatalog.ts`;
- `src/hooks/useTheme.ts` and tests;
- `src/components/editor-content/useEditorContentModel.ts`;
- `src/components/editor-content/EditorContentLayout.tsx`;
- `src/components/SingleEditorView.tsx`;
- `src/components/EditorTheme.css`;
- `src/components/Editor.css`.

### Acceptance criteria

- The catalog has a schema version and exhaustive typed fields.
- A deliberate token omission causes a test, type-check, or build failure.
- Runtime normalization of any unknown theme ID returns `default`.
- The editor theme is resolved once and variables are applied from one documented canvas owner.
- `Default` Light and Dark match the Phase 0 baseline, except separately documented WCAG fixes.
- Rich editor behavior, content, selection, and save behavior are unchanged.
- No unfinished theme is user-selectable.
- Phase 1 is reviewed and accepted before Phase 2 starts.

### Required validation

Run the standard gates plus focused theme and editor tests and `pnpm build`.

### Hold point

Stop after proving catalog completeness and `Default` parity.

## Phase 1 Acceptance Record

### Outcome

- Replaced the former untyped `src/theme.json` editor configuration with a typed,
  schema-versioned catalog in `src/editorThemes/editorThemeCatalog.ts`.
- The catalog contains exactly `default`, `code`, `editorial`, and `canvas`; every family has
  complete Light and Dark variants and the full official token shape.
- Runtime selection remains deliberately limited to `default`. The other three catalog entries
  are complete declaration-time definitions but are not exposed through Settings, persistence,
  commands, or renderer switching in this phase.
- `Default` keeps the existing typography, dimensions, semantic application colors, code-block
  compatibility values, Rich/Raw content behavior, and save behavior.
- `useEditorTheme` is now the single React resolution point. `EditorContentLayout` owns one
  `editor-theme-scope` below the breadcrumb and applies the variables once around either the
  Rich or Raw surface.
- Phase 2 has not started: no `editor_theme` setting, localStorage mirror, startup prepaint,
  Settings card, or command-palette action was added.

### Requirements Covered

- THM-001, THM-002, THM-007, THM-008, THM-009: typed four-family catalog, complete variants,
  exact token-shape validation, and unknown-ID normalization.
- THM-011, THM-012, THM-013: central editor-canvas scope shared by Rich and Raw layout while
  keeping the breadcrumb and application shell outside the scope.
- THM-019: Default Light/Dark typography, dimensions, compatibility colors, and visual baseline
  parity preserved.

### Changed Files

- `src/editorThemes/editorThemeCatalog.ts`: typed catalog, schema, complete token contracts,
  runtime validation, ID normalization, effective-variant resolution, and CSS-variable bridge.
- `src/editorThemes/editorThemeCatalog.test.ts`: catalog identity, selection gate, completeness,
  invalid-schema/token rejection, normalization, flattening, and Default parity tests.
- `src/theme.json`: removed obsolete untyped source after all runtime consumers moved to the
  catalog.
- `src/hooks/useTheme.ts`: resolves `default` against the document Light/Dark appearance and
  emits catalog variables plus the effective editor-theme identity.
- `src/components/editor-content/useEditorContentModel.ts`: carries the resolved theme identity
  to the layout.
- `src/components/editor-content/EditorContentLayout.tsx`: applies one central theme scope and
  removes the duplicate Rich-editor variable injection.
- `src/components/editor-content/EditorContentLayout.test.tsx`: protects the single scope and
  variable ownership boundary.
- `src/components/SingleEditorView.tsx`: removes the second `useEditorTheme` resolution and
  inline variable style.
- `src/components/EditorTheme.css`: documents and styles the central editor-theme scope while
  retaining existing compatibility variables.
- `docs/ARCHITECTURE.md`: records editor-theme ownership and the new catalog boundary.
- `docs/ABSTRACTIONS.md`: records the catalog, resolution point, scope, and compatibility plan.
- `docs/GETTING-STARTED.md`: updates the source map and styling guidance.
- `docs/editor-themes-development-plan.md`: updates the implementation map and this acceptance
  record.

### Tests Added or Changed

- `src/editorThemes/editorThemeCatalog.test.ts`: passed; 9 catalog contract tests.
- `src/components/editor-content/EditorContentLayout.test.tsx`: passed; single central scope
  ownership test added, with the existing 12 layout tests still passing.
- Existing `src/hooks/useTheme.test.ts`: passed; Default compatibility output remains covered.
- Existing editor regression set (`EditorTheme` CSS tests, `Editor`, `SingleEditorView`, and
  `EditorContentLayout`): passed; 6 focused files / 28 tests and 3 component files / 95 tests.
- `tests/smoke/editor-themes-phase-0-baseline.spec.ts`: passed; Rich/Raw Light/Dark baseline
  behavior and fixture byte identity remain covered.

### Commands Run

- `pnpm lint`: passed; ESLint completed with zero warnings.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm test`: passed; 340 files and 3,059 tests passed, release fixtures 5/5, product identity
  1/1.
- `cargo test --manifest-path src-tauri/Cargo.toml`: passed; 600/600.
- `pnpm build`: passed after the token flattener parameter was corrected; Vite transformed 9,321
  modules and completed the production build. Existing dynamic-import and large-chunk warnings
  remained, with no build errors.
- `pnpm exec vitest run src/editorThemes/editorThemeCatalog.test.ts src/hooks/useTheme.test.ts src/components/editor-content/EditorContentLayout.test.tsx`:
  passed; 3 files / 21 tests.
- `pnpm exec vitest run src/editorThemes/editorThemeCatalog.test.ts src/hooks/useTheme.test.ts src/components/editor-content/EditorContentLayout.test.tsx src/components/EditorTheme.regressions.test.ts src/components/EditorTheme.paragraphSpacing.test.ts src/components/EditorTheme.scrollBeyondLastLine.test.ts`:
  passed; 6 files / 28 tests.
- `pnpm exec vitest run src/components/SingleEditorView.test.tsx src/components/Editor.test.tsx src/components/editor-content/EditorContentLayout.test.tsx`:
  passed; 3 files / 95 tests.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202 PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts tests/smoke/editor-themes-phase-0-baseline.spec.ts --project=chromium`:
  passed; 1/1 in 4.6s using the project-local Chromium runtime.
- `git diff --check`: passed; no whitespace errors. No Git write operation or history change
  was performed.

### Manual Acceptance

- Environment: the existing local Vite service at `http://127.0.0.1:5202/`, with the project
  local Chromium runtime under `.playwright-browsers/`.
- Review artifacts:
  - `docs/editor-themes-baseline/editor-themes-phase-0-rich-light.png`
  - `docs/editor-themes-baseline/editor-themes-phase-0-rich-dark.png`
  - `docs/editor-themes-baseline/editor-themes-phase-0-raw-light.png`
  - `docs/editor-themes-baseline/editor-themes-phase-0-raw-dark.png`
  - `docs/editor-themes-baseline/editor-themes-phase-0-observed.json`
- Observed result: the four baseline screenshots and observed JSON remain consistent with the
  Phase 0 Default baseline; Rich remains 15px with an 820px max width and two code blocks; Raw
  retains its native line-number gutter; seven Callouts, five highlights, math, Mermaid, image,
  mixed Latin/CJK text, and the original fixture bytes remain intact.
- Acceptance method: open the local URL, compare Rich Light/Dark and Raw Light/Dark against the
  four artifacts, and confirm the page still shows the current Default presentation without a
  new theme selector or persistence behavior.
- Acceptance standard: the Default baseline must remain visually and behaviorally unchanged;
  the catalog contract must report exactly four IDs, both variants for every ID, only `default`
  selectable at runtime, and rejection of a missing token, duplicate ID, extra token, missing
  variant, or wrong schema version. No note, frontmatter, Project, Settings, or localStorage
  data may change.

### Data and Compatibility

- Settings migration behavior: unchanged; `editor_theme` is intentionally not introduced until
  Phase 2.
- localStorage behavior: unchanged; no editor-theme mirror or startup attribute is introduced.
- note/frontmatter behavior: unchanged; the smoke test confirms the representative fixture is
  byte-identical after Rich/Raw and Light/Dark checks.
- Project behavior: unchanged; smoke QA uses a temporary fixture-vault copy and leaves the
  repository's demo and user Projects untouched.
- CSS compatibility: existing `--editor-*`, `--colors-*`, application semantic variables, and
  code-block aliases remain available. Their planned consolidation is deferred to the renderer
  adapter phases.

### Known Limitations or Risks

- `code`, `editorial`, and `canvas` are complete catalog definitions but intentionally not
  user-selectable yet. Their renderer-specific typography, syntax, Mermaid, Callout, and width
  behavior belongs to later phases.
- The current `Default` bridge still relies on application semantic variables for its baseline
  colors; the dedicated renderer adapters will consume the catalog's semantic roles in later
  phases.
- The production build retains pre-existing Vite dynamic-import and large-chunk warnings; they
  do not affect this phase's behavior or build success.

### Deviations from Plan

- Used the planned typed TypeScript replacement path instead of retaining `src/theme.json`;
  this removes the duplicate untyped source rather than creating a second source of truth.
- Kept the catalog's non-default definitions declaration-time materialized from complete role
  palettes so the Phase 1 file stays reviewable and compact. Runtime validation still rejects
  missing official tokens and never falls back between released theme IDs.

### Next-Phase Preconditions

- [x] Catalog has exactly four stable IDs and complete Light/Dark variants.
- [x] Missing tokens, duplicate IDs, extra tokens, missing variants, and wrong schema versions
  fail validation; unknown IDs normalize to `default`.
- [x] Default Light/Dark dimensions and compatibility colors match the Phase 0 baseline.
- [x] Rich and Raw content behavior and fixture bytes remain unchanged.
- [x] Required static, unit, Rust, build, and project-local smoke validations pass.
- [ ] Owner reviews the four baseline artifacts and confirms Default Light/Dark parity.
- [ ] Owner explicitly accepts Phase 1.
- [ ] Phase 2 remains unstarted until the two owner-acceptance items above are checked.

## Phase 2 - Persistence, Startup Mirror, and Failure-Safe Coordinator

### Goal

Add a global installation-local `editor_theme` setting and flicker-free startup behavior without yet exposing new theme UI.

### Prerequisites

- Phase 1 accepted.

### Red tests

- TypeScript, Rust, and mock settings round-trip all four valid IDs.
- Missing settings resolve to `default` without rewriting note or Project data.
- Invalid native and local values normalize to `default`.
- Prepaint and TypeScript normalization accept the same ID set.
- Native settings override a stale local mirror after load.
- A failed native save restores the previous effective theme and local mirror.

### Work

1. Add `editor_theme?: EditorThemeId | null` to the renderer Settings contract.
2. Add the equivalent optional field and strict normalization to Rust settings. Preserve compatibility with old JSON files.
3. Update `EMPTY_SETTINGS`, renderer normalization, mock handlers, mock defaults, and explicit mock save projections.
4. Add a dedicated editor-theme localStorage key and safe read/write helpers. Keep it separate from `theme_mode` storage.
5. Extend the pre-React startup script to set only a validated `data-editor-theme` identity. Do not widen `data-theme` beyond Light/Dark.
6. Reapply the cached identity in `main.tsx` before React mounts, then reconcile to native settings after load.
7. Implement one persistence coordinator for optimistic palette changes and rollback. The coordinator must update the local mirror only after native persistence succeeds.
8. Keep the setting global across Projects. Do not add vault commands, vault settings, frontmatter, or Project registry fields.

### Likely files

- `src/types.ts`;
- `src/hooks/useSettings.ts` and tests;
- `src/hooks/useAppPreferences.ts` or a dedicated editor-theme preference hook;
- `src/lib/` editor-theme normalization/storage module and tests;
- `src/constants/appStorage.ts` and tests;
- `src/main.tsx` and startup tests;
- `index.html` and prepaint tests;
- `src-tauri/src/settings.rs` and Rust tests;
- `src/mock-tauri/mock-handlers.ts` and tests.

### Acceptance criteria

- All valid IDs persist and survive restart in native and browser-mode backends.
- Old settings files without `editor_theme` load as `Default`.
- Invalid IDs cannot reach the document attribute or theme resolver.
- Startup applies the cached editor identity before React and native settings later correct stale cache.
- Cache access failure does not block startup.
- A simulated save failure leaves both effective theme and cache at their previous values and produces an error result consumable by UI.
- No note, Project, or vault persistence format changes.
- Phase 2 is reviewed and accepted before Phase 3 starts.

### Required validation

Run standard gates, `pnpm build`, focused startup/settings tests, and manually restart browser mode and a local Tauri build.

### Hold point

Stop after persistence and startup reconciliation are accepted.

## Phase 3 - Real Theme Laboratory, Fonts, and Visual Token Freeze

### Goal

Use the real renderer to design, compare, accessibility-check, and freeze the complete Light/Dark tokens for `Code`, `Editorial`, and `Canvas` before product UI integration.

### Prerequisites

- Phase 2 accepted.

### Red tests

- Bundled font URLs resolve from a production build without network access.
- Internal CSS family names do not alter the computed family for app shell or `Default`.
- Every theme and variant satisfies schema completeness.
- Automated contrast checks cover approved core foreground/background pairs.

### Work

1. Obtain approved font files for Inter, Source Serif 4, and JetBrains Mono. Include only needed variable files or weights.
2. Add upstream license files and a source/version record.
3. Register fonts with isolated `Tolaria ...` family names. Add complete system fallback stacks for CJK and other scripts.
4. Build an internal-only theme laboratory using the actual read-only rich rendering path and representative fixture. It must compare:
   - four themes;
   - Light and Dark;
   - desktop and narrow widths;
   - Normal, Wide, and theme-recommended width;
   - English plus internal mixed CJK QA content.
5. Establish exact tokens for all four themes. `Default` remains the baseline.
6. Run contrast tooling on all core pairs. Treat syntax tokens as semantic combinations against code and Raw surfaces, not isolated swatches.
7. Review the design with a product/design reviewer and freeze the v1 token values. Later material visual changes require explicit review under THM-010.
8. Keep the laboratory development-only or test-only. It is not a user-visible theme editor or import surface.

### Theme design acceptance

- `Default`: no unexplained baseline drift.
- `Code`: compact sans-serif technical reading, cold-neutral palette, clear blue accent, strong table/code/inline-code hierarchy.
- `Editorial`: Source Serif body, Inter headings, narrower measure, relaxed rhythm, warm paper/warm-dark surface, restrained burgundy.
- `Canvas`: Inter body, wider measure, stronger hierarchy and content grouping, cool-neutral/charcoal surfaces, indigo with limited purple.

### Acceptance criteria

- All font licenses and exact font source/version metadata are present.
- Production assets load offline in browser preview and packaged Tauri app.
- App shell and `Default` computed font behavior remain unchanged by font registration.
- Four complete Light/Dark token sets pass schema checks.
- Required core combinations pass WCAG AA.
- Desktop, narrow, English, and mixed-CJK review artifacts are accepted.
- The v1 token set is explicitly frozen by the reviewer.
- Phase 3 is accepted before renderer integration starts.

### Required validation

Run standard gates, `pnpm build`, font/contrast tests, and package-level manual font inspection in Tauri.

### Hold point

Stop. Do not wire unfinished visual tokens into production Settings or commands.

## Phase 3 Acceptance Record

### Outcome

- Added the licensed Inter, Source Serif 4, and JetBrains Mono Latin variable font assets
  under isolated `Tolaria ...` family names, with local-only CSS sources, upstream licenses,
  exact version metadata, and content hashes.
- Added the internal development-only theme laboratory using the real read-only rich Markdown
  rendering path. It compares `default`, `code`, `editorial`, and `canvas` across Light/Dark,
  desktop/narrow viewports, Theme default/Normal/Wide width modes, and mixed Latin/CJK content.
- Added complete Light/Dark visual token definitions, semantic contrast checks, and production
  font-asset verification. `Default` keeps the compatibility font families and existing shell
  boundary; designed themes use the isolated bundled families.
- Generated the 12-state laboratory observation matrix and four review screenshots. Phase 4
  renderer integration, Settings exposure, and command-palette exposure remain intentionally
  unavailable. The owner reviewed the visual matrix, explicitly froze the v1 token set, and
  accepted Phase 3.

### Requirements Covered

- THM-001, THM-002, THM-020, THM-021, THM-022, THM-024, THM-025, THM-026, THM-027, THM-028,
  THM-029, THM-030, THM-031, THM-032, THM-033, THM-034, THM-035, THM-036, THM-059, THM-062:
  complete four-family Light/Dark laboratory coverage, bundled font contract, semantic syntax
  and renderer tokens, presentational line-number rules, and WCAG AA core-pair checks.

### Changed Files

- `src/editorThemes/editorThemeCatalog.ts`, `src/editorThemes/editorThemeCatalog.test.ts`:
  complete visual token values and catalog coverage used by the laboratory.
- `src/editorThemes/EditorThemeLaboratory.tsx`, `src/editorThemes/EditorThemeLaboratory.css`,
  `src/editorThemes/editorThemeLaboratoryModel.ts`, `src/editorThemes/editorThemeLaboratoryFixture.ts`,
  `src/editorThemes/editorThemeLaboratory.test.ts`: internal real-renderer laboratory, fixture,
  width modes, and layout contract.
- `src/editorThemes/editorThemeContrast.ts`, `src/editorThemes/editorThemeContrast.test.ts`:
  WCAG relative-luminance and core foreground/background-pair checks.
- `src/editorThemes/editorThemeFonts.ts`, `src/editorThemes/editorThemeFonts.css`,
  `src/editorThemes/editorThemeFonts.test.ts`, `src/editorThemes/fonts/*`: isolated local font
  registration, fallback stacks, licenses, and asset metadata.
- `scripts/verify-editor-theme-font-assets.mjs`, `scripts/editor-theme-font-assets.test.mjs`,
  `package.json`: production CSS/font package verification and test script registration.
- `src/main.tsx`, `.gitignore`: development-only laboratory entry point and ignored project-local
  Playwright runtime support.
- `tests/smoke/editor-themes-phase-3-laboratory.spec.ts`: complete responsive theme-matrix smoke
  test and artifact generation.
- `docs/editor-themes-baseline/editor-theme-font-sources.md`: font source, version, license,
  subset, and SHA-256 record.
- `docs/editor-themes-baseline/editor-themes-phase-3-laboratory-*.png`,
  `docs/editor-themes-baseline/editor-themes-phase-3-laboratory-observed.json`: review artifacts.

### Tests Added or Changed

- `src/editorThemes/editorThemeFonts.test.ts`: passed; local asset, license, isolated-family,
  and Default-font-boundary tests.
- `src/editorThemes/editorThemeContrast.test.ts`: passed; luminance calculation and all released
  theme/variant core-pair checks.
- `src/editorThemes/editorThemeLaboratory.test.ts`: passed; laboratory width and scoped-style
  contract tests.
- `scripts/editor-theme-font-assets.test.mjs`: passed; production font verification script tests.
- `tests/smoke/editor-themes-phase-3-laboratory.spec.ts`: passed; 1/1 test covering 12 matrix
  states, four themes per state, fonts, content coverage, overflow, and screenshots.

### Commands Run

- `pnpm lint`: passed; ESLint completed with zero warnings.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm test`: passed; 346 files and 3,083 tests, including the font-asset tests.
- `cargo test --manifest-path src-tauri/Cargo.toml`: passed; 603/603.
- `pnpm build`: passed; 9,327 modules built. Existing Vite dynamic-import and large-chunk
  warnings remained without build errors.
- `pnpm editor-theme:verify-font-assets`: passed; all 5 local WOFF2 font faces resolved from
  production CSS and passed the WOFF2 signature check.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202
  PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts
  tests/smoke/editor-themes-phase-3-laboratory.spec.ts --project=chromium`: passed; 1/1 in
  8.1s with the project-local Chromium runtime.
- `./scripts/build-macos-arm64.local`: passed; packaged the local arm64 Tauri app.
- `git diff --check`: passed; no whitespace errors. No Git write operation or history change
  was performed.

### Manual Acceptance

- Environment: local browser laboratory at `http://127.0.0.1:5202/?editor-theme-lab=1` and the
  packaged arm64 Tauri app at
  `src-tauri/target/aarch64-apple-darwin/release/bundle/macos/Markora Dev.app`.
- Browser matrix: 2 viewports x 2 resolved appearance variants x 3 width modes x 4 themes =
  48 preview instances across 12 observed states. The matrix recorded no alert, no page-level
  horizontal overflow, positive preview/editor widths, 7 Callouts, 5 highlights, 1 table,
  1 math block, 1 Mermaid diagram, 1 image, and mixed CJK content in every preview. Inter,
  Source Serif, and JetBrains Mono all reported loaded from local assets.
- Review artifacts: `docs/editor-themes-baseline/editor-themes-phase-3-laboratory-desktop-light.png`,
  `editor-themes-phase-3-laboratory-desktop-dark.png`,
  `editor-themes-phase-3-laboratory-narrow-light.png`,
  `editor-themes-phase-3-laboratory-narrow-dark.png`, and
  `editor-themes-phase-3-laboratory-observed.json`.
- Tauri package inspection: the arm64 package was launched locally, passed `codesign --verify
  --deep --strict`, and embedded all five local font resources as hashed `/assets/*.woff2`
  entries in the packaged frontend binary. The app shell and `Default` computed font family
  remained on the compatibility stack; themed previews resolved to the isolated internal
  families.
- Acceptance standard: approve the four theme identities and all Light/Dark token values for
  desktop and narrow views, confirm mixed-CJK fallback is acceptable, and explicitly freeze the
  v1 token set. The owner confirmed that the visual result is acceptable and froze the v1 token
  set in this task.

### Data and Compatibility

- Settings migration behavior: unchanged from Phase 2; no new persistence or user-facing
  selection surface was added in Phase 3.
- localStorage behavior: unchanged; the laboratory reads explicit controls and does not write
  the startup mirror.
- note/frontmatter behavior: unchanged; the fixed fixture is imported read-only for the lab and
  no note bytes, frontmatter, dirty state, or save event are changed.
- Project behavior: unchanged; the lab does not read or write a Project. The smoke test uses the
  repository fixture and its bundled attachment only.

### Known Limitations or Risks

- The laboratory is development/test-only and is not a user-visible theme editor. Production
  renderer integration remains the explicit Phase 4 scope.
- Latin font subsets intentionally rely on explicit platform/system fallback for CJK and other
  unsupported glyph ranges; full CJK font files are not bundled in v1.
- The default user Playwright cache remains unsuitable for this project because of its stale
  installer lock/incomplete package. Validation must keep using the command-scoped ignored
  `.playwright-browsers/` runtime recorded in `AGENTS.md`.

### Deviations from Plan

- No product-behavior deviation. The laboratory uses the planned development-only query entry
  point and the planned fixed fixture; no Settings, command, or production renderer selection
  path was introduced.
- The visual freeze was recorded only after the owner reviewed the artifacts; automated tests were
  not used as a substitute for that approval.

### Next-Phase Preconditions

- [x] All five production font faces have local WOFF2 assets, licenses, exact source metadata,
  and verified production URLs.
- [x] Four complete Light/Dark token sets pass schema validation and core WCAG AA checks.
- [x] Desktop, narrow, Light, Dark, Theme default, Normal, Wide, English, and mixed-CJK
  laboratory states pass the focused smoke test and have review artifacts.
- [x] The packaged arm64 Tauri app has been launched and its local font resources inspected.
- [x] Owner/design reviewer explicitly accepts the visual identities and freezes the v1 token set.
- [x] Owner explicitly accepts Phase 3.
- [x] Phase 4 remains unstarted at this handoff and requires a separate explicit next-phase start.

## Phase 4 - Rich Editor and Shared Canvas Integration

### Goal

Apply all four accepted themes to the central canvas and rich Markdown renderer without remounting the editor or changing content behavior.

### Prerequisites

- Phase 3 accepted and tokens frozen.

### Red tests

- Effective family and resolved appearance select the correct scoped variables.
- Switching theme preserves the existing editor instance, document, dirty state, selection, undo/redo, and scroll.
- Central canvas background changes across its full area; shell surfaces do not.
- Content-owned controls use editor tokens; application-owned popovers/menus retain app tokens.
- Responsive rules preserve safe padding and horizontal overflow behavior.

### Work

1. Apply `data-editor-theme` and effective variant tokens to one central canvas scope shared by Rich and Raw layout.
2. Migrate rich editor typography, headings, lists, checkboxes, links, wikilinks, blockquotes, tables, rules, inline styles, selection, semantic highlights, and content-embedded controls to the typed contract.
3. Keep formatting toolbar, slash menu, link popovers, focus rings, drag handles, and context menus on application tokens.
4. Ensure the canvas surface covers the complete central editing region without creating a floating-paper-card layout.
5. Implement shared narrow-window rules and theme-recommended widths while preserving explicit Normal/Wide behavior until Phase 8 completes the inheritance UI.
6. Ensure image and other independent media presentation remains structurally unchanged.
7. Add an explicit update path that changes CSS variables/attributes only. Do not use a React key or editor reconstruction to apply themes.

### Acceptance criteria

- All four themes visibly apply to rich Markdown in both appearance variants.
- App shell, tabs, Settings, menus, and independent dialogs do not inherit editor theme variables.
- Runtime switching preserves editor instance identity, content bytes, dirty state, selection, history, and scroll.
- No note save or serialization callback is triggered by a theme change.
- Narrow and Wide layouts meet THM-058.
- Default remains within the accepted baseline.
- Phase 4 is reviewed in the real Tauri editor and accepted before Raw integration.

### Required validation

Run standard gates, `pnpm build`, focused rich editor tests, and a targeted Playwright flow that asserts content and selection survive theme switching.

### Hold point

Stop after rich editor and canvas behavior are accepted.

## Phase 4 Acceptance Record

### Outcome

- Applied all four frozen editor theme families to the central Rich editor canvas and its
  document-owned content surfaces in both resolved Light and Dark variants.
- Kept the application shell, Rich find bar, command palette, Settings, and independent dialogs
  outside the editor theme variable scope.
- Preserved the existing Rich editor instance, document bytes, dirty state, selection,
  undo/redo history, and scroll position while switching themes. Phase 5 Raw editor work is now
  the next iteration; Phase 6 specialized renderer work remains unavailable.

### Requirements Covered

- THM-011, THM-012, THM-013, THM-014, THM-015, THM-017, THM-018, THM-019, THM-020, THM-021,
  THM-022, THM-058, THM-061

### Changed Files

- `src/components/editor-content/EditorContentLayout.tsx`: centralizes the Rich/Raw canvas
  scope boundary and keeps application-owned find controls outside it.
- `src/components/EditorTheme.css`: routes Rich document surfaces and embedded controls through
  editor-theme variables and adds narrow-window safety padding.
- `src/components/Editor.css`: bounds the editor container and preserves safe narrow-window
  layout behavior.
- `src/components/editor-content/EditorContentLayout.test.tsx`: protects scope ownership,
  runtime updates, and the no-save/no-editor-callback switching contract.
- `src/components/EditorTheme.regressions.test.ts`: protects themed document and embedded-control
  token routing.
- `tests/smoke/editor-themes-phase-4-rich-editor.spec.ts`: covers all families/variants,
  state preservation, shell isolation, and narrow/Wide Rich layout behavior.

### Tests Added or Changed

- `src/components/editor-content/EditorContentLayout.test.tsx`: passed; central scope and
  runtime-switch regression coverage remains green.
- `src/components/EditorTheme.regressions.test.ts`: passed; Rich token ownership coverage.
- `tests/smoke/editor-themes-phase-4-rich-editor.spec.ts`: passed; `3/3` targeted browser smoke
  tests using the project-local Chromium runtime.

### Commands Run

- `pnpm lint`: passed; ESLint completed with zero warnings.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm test`: passed; `346` files and `3,086` tests, plus release/product/font script tests.
- `cargo test --manifest-path src-tauri/Cargo.toml`: passed; `603/603`.
- `pnpm build`: passed; TypeScript and Vite production build completed without errors. Existing
  Vite dynamic-import and large-chunk warnings remain.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202
  PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts
  tests/smoke/editor-themes-phase-0-baseline.spec.ts --project=chromium`: passed; `1/1`.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202
  PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts
  tests/smoke/editor-themes-phase-4-rich-editor.spec.ts --project=chromium`: passed; `3/3`.
- `git diff --check`: passed; no whitespace errors. No Git write operation or history change
  was performed.

### Manual Acceptance

- Environment: local frontend at `http://127.0.0.1:5202/`, with the existing local Tauri build
  available for native review.
- Steps: open the representative note in Rich mode, switch among `Default`, `Code`, `Editorial`,
  and `Canvas` in Light and Dark appearance, edit text, select text, scroll, use Undo/Redo, open
  Find/Settings/command surfaces, and repeat at a narrow window with Normal and Wide width.
- Observed result: all four families changed the Rich canvas and document-owned colors/typography;
  shell-owned surfaces stayed on application tokens; content, selection, history, dirty state,
  scroll, and note bytes remained unchanged by theme switching; narrow Normal/Wide layouts stayed
  within the viewport.
- Acceptance standard: Rich theme switching must be presentation-only, preserve the accepted
  Default baseline, keep application surfaces isolated, and satisfy the shared narrow-window
  safety rule. The owner confirmed the result is acceptable and requested the next iteration.

### Data and Compatibility

- Settings migration behavior: unchanged; Phase 4 consumes the existing resolved document theme
  identity and adds no new persistence format.
- localStorage behavior: unchanged; no theme-switch write is performed by the Rich canvas.
- note/frontmatter behavior: unchanged; switching themes caused no serialization/save callback and
  left fixture bytes identical.
- Project behavior: unchanged; no Project registry, vault, or note data is used for theme state.

### Known Limitations or Risks

- Raw CodeMirror still uses its pre-Phase-5 hard-coded theme adapter until the next iteration.
- Mermaid, KaTeX, Callout-family ownership, and semantic highlight renderer adapters remain Phase 6
  work even where Rich CSS variables already provide compatibility coverage.
- The default user Playwright cache remains unsuitable; project-local `.playwright-browsers/` is
  required for browser smoke validation.

### Deviations from Plan

- No product behavior deviation. The existing explicit Normal/Wide width actions remain intact;
  theme-recommended inheritance is deferred to Phase 8 as planned.

### Next-Phase Preconditions

- [x] Phase 3 token set is frozen and accepted.
- [x] All four themes render in Rich Light and Dark variants.
- [x] Rich editor identity, content, dirty state, selection, history, and scroll survive switching.
- [x] Shell-owned controls remain outside the editor theme scope.
- [x] Focused Rich smoke, standard checks, Rust tests, build, and baseline smoke pass.
- [x] Owner explicitly accepts Phase 4 and requests the next iteration.
- [ ] Phase 5 must stop after Raw/syntax acceptance; Phase 6 remains unstarted.

## Phase 5 - Raw Editor and Unified Syntax Palette

### Goal

Apply the effective editor theme to CodeMirror without remounting it, and align Raw and rich syntax semantics.

### Prerequisites

- Phase 4 accepted.

### Red tests

- CodeMirror reconfigures font, size, line height, padding, background, text, gutter, active line, selection, and syntax roles when theme changes.
- Reconfiguration preserves document, selection, scroll, history, language mode, and unsaved state.
- Raw mode uses internal JetBrains Mono for non-Default themed modes with fallback behavior.
- Rich and Raw adapters map the same semantic syntax roles.

### Work

1. Replace hard-coded Raw font and color constants with editor-theme semantic roles.
2. Use CodeMirror `Compartment` or an equivalent reconfiguration boundary; do not remount the view.
3. Theme gutters and native Raw line numbers, active line, selection, caret, frontmatter, Markdown source markers, fenced languages, and supported raw file languages.
4. Define explicit Shiki and CodeMirror mappings from the same syntax role contract. Approximate only where an engine lacks an equivalent token type.
5. Keep Raw search controls and keyboard focus styling application-owned.
6. Verify Rich/Raw transitions do not cause serialization beyond existing transition behavior and do not introduce a theme-related write.

### Acceptance criteria

- Raw mode clearly matches all four theme families and both appearance variants.
- The CodeMirror view is reconfigured, not recreated.
- Selection, undo history, unsaved text, language mode, and scroll survive theme switching.
- Rich and Raw semantic token comparison is reviewed and accepted.
- Raw line numbers are present exactly once.
- Default Raw behavior has no unexplained regression.
- Phase 5 is accepted before specialized renderer work.

### Required validation

Run standard gates, `pnpm build`, CodeMirror tests, Rich/Raw transition tests, and targeted browser/native manual checks.

### Hold point

Stop after Raw and syntax acceptance.

## Phase 5 Acceptance Record

### Outcome

- Applied the effective editor theme to the Raw CodeMirror editor for all four declared theme
  families and both resolved Light/Dark variants.
- Replaced Raw's hard-coded presentation values with catalog-backed typography, canvas, gutter,
  active-line, selection, caret, frontmatter, Markdown, and supported-language syntax roles.
- Reconfigured one existing CodeMirror `EditorView` through a `Compartment`; document content,
  selection, scroll, undo/redo history, language mode, and unsaved state remain intact while the
  theme changes.
- Kept Raw find/replace controls on application-shell tokens and retained native Raw line numbers
  exactly once. Phase 6 specialized renderer work remains unstarted.

### Requirements Covered

- THM-013, THM-015, THM-017, THM-019, THM-020, THM-021, THM-022, THM-025, THM-026, THM-027,
  THM-029, THM-030, THM-032, THM-061

### Changed Files

- `src/components/RawEditorView.tsx`: accepts the effective theme and applies the editor canvas
  token to the Raw root while preserving application-owned find controls.
- `src/components/RawEditorView.test.tsx`: protects the Raw canvas ownership boundary.
- `src/components/editor-content/EditorContentLayout.tsx`: passes the resolved theme through the
  Raw layout path and keeps the shared theme scope around the active editor surface.
- `src/components/editor-content/EditorContentLayout.test.tsx`: protects the central Rich/Raw
  scope and no-save switching contract.
- `src/components/editor-content/useEditorContentModel.ts`: exposes the resolved theme object
  from the single `useEditorTheme` resolution point.
- `src/extensions/rawEditorSyntaxRoles.ts`: maps catalog syntax tokens to the Raw semantic role
  contract.
- `src/extensions/rawEditorTheme.ts`: owns CodeMirror chrome, syntax, and frontmatter theme
  construction from the effective catalog variant.
- `src/extensions/rawEditorTheme.test.ts`: protects Raw token projection and shared role mapping.
- `src/extensions/frontmatterHighlight.ts`: accepts effective theme variants and makes frontmatter
  styling reconfigurable with the CodeMirror theme.
- `src/extensions/markdownHighlight.ts`: projects the shared syntax roles into CodeMirror
  Markdown highlighting.
- `src/extensions/rawEditorLanguage.ts`: composes language parsers without duplicate default
  syntax/frontmatter themes.
- `src/hooks/useCodeMirror.ts`: adds the CodeMirror `Compartment` update path without remounting
  the view.
- `src/hooks/useCodeMirror.test.ts`: protects in-place reconfiguration and state preservation.
- `tests/smoke/editor-themes-phase-5-raw-editor.spec.ts`: covers all families/variants, Raw
  state preservation, native line numbers, syntax/frontmatter colors, and shell isolation.

### Tests Added or Changed

- `src/extensions/rawEditorTheme.test.ts`, `src/hooks/useCodeMirror.test.ts`, and related Raw
  editor tests: passed in the focused Vitest runs; the final full suite also passed.
- `tests/smoke/editor-themes-phase-5-raw-editor.spec.ts`: passed; `2/2` targeted browser smoke
  tests using the project-local Chromium runtime.

### Commands Run

- `pnpm lint`: passed; ESLint completed with zero warnings after moving the theme-ref update into
  an effect-safe boundary.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm test`: passed; `347` files and `3,094` tests, plus release/product/font script tests.
- `cargo test --manifest-path src-tauri/Cargo.toml`: passed; `603/603`.
- `pnpm build`: passed; TypeScript and Vite production build completed after transforming `9,329`
  modules. Existing dynamic-import and large-chunk warnings remain.
- `pnpm exec vitest run src/extensions/rawEditorTheme.test.ts src/hooks/useCodeMirror.test.ts
  src/components/RawEditorView.test.tsx src/components/editor-content/EditorContentLayout.test.tsx
  src/components/EditorTheme.regressions.test.tsx src/extensions/markdownHighlight.test.ts
  src/extensions/frontmatterHighlight.test.ts`: passed; `6` files / `63` tests in the final
  focused run. The related language parser coverage is included in the full suite; no
  `src/extensions/rawEditorLanguage.test.ts` file exists in this checkout.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202
  PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts
  tests/smoke/editor-themes-phase-0-baseline.spec.ts --project=chromium`: passed; `1/1`.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202
  PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts
  tests/smoke/editor-themes-phase-4-rich-editor.spec.ts --project=chromium`: passed; `3/3`.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202
  PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts
  tests/smoke/editor-themes-phase-5-raw-editor.spec.ts --project=chromium`: passed; `2/2`.
- `git diff --check`: passed; no whitespace errors. No Git write operation or history change was
  performed.

### Manual Acceptance

- Environment: local frontend at `http://127.0.0.1:5202/`, with the project-local Chromium
  runtime in the ignored `.playwright-browsers/` directory and the local Tauri build available
  for native review.
- Steps: open the representative Markdown note, enter Raw mode, switch among `Default`, `Code`,
  `Editorial`, and `Canvas` in Light and Dark appearance, edit and select text, scroll, use
  Undo/Redo, open Raw Find/Replace, and compare syntax/frontmatter colors. Repeat the Rich/Raw
  transition without saving.
- Observed result: Raw typography, canvas, gutter, active line, selection, caret, frontmatter,
  and syntax colors follow the selected family and resolved appearance; the same CodeMirror view
  remains mounted; content, selection, scroll, history, language mode, dirty state, and fixture
  bytes remain unchanged by theme switching; line numbers appear once; Raw Find/Replace remains
  application-owned.
- Artifacts: `docs/editor-themes-baseline/editor-themes-phase-5-raw-editor-dark-canvas.png`.
- Acceptance standard: all Phase 5 criteria above must hold in both appearance variants for all
  four families, with no unexplained Default regression and no Phase 6 behavior present.

### Data and Compatibility

- Settings migration behavior: unchanged; Phase 5 consumes the already resolved installation-local
  editor theme and adds no new settings or native commands.
- localStorage behavior: unchanged; Raw theme switching does not write the startup mirror or any
  other browser storage.
- note/frontmatter behavior: unchanged; CodeMirror edits still use the existing raw save path;
  theme changes do not serialize, save, or modify frontmatter, and the fixture remains byte
  identical.
- Project behavior: unchanged; no Project registry, path, or Project file is used for theme state.

### Known Limitations or Risks

- Rich fenced-code/Shiki palette, rich line-number presentation, Mermaid, KaTeX, Callouts, and
  semantic highlight renderer adapters remain Phase 6 work.
- The default user-level Playwright cache remains unsuitable for this checkout; browser smoke
  validation must continue to use the command-scoped project-local runtime.
- Native packaged Tauri manual verification is still a handoff item; browser smoke covers the
  renderer path and no native-only theme command or settings behavior was changed in Phase 5.

### Deviations from Plan

- No product behavior deviation. `frontmatterHighlightTheme()` uses a replaceable
  `EditorView.theme()` rather than `baseTheme()` so theme-specific YAML colors are removed and
  replaced together with the CodeMirror `Compartment`; this is required to satisfy the stated
  in-place reconfiguration contract.

### Next-Phase Preconditions

- [x] Phase 4 was accepted before Raw integration.
- [x] All four families render in Raw Light and Dark variants.
- [x] The CodeMirror view is reconfigured in place and preserves document, selection, scroll,
  history, language mode, and unsaved state.
- [x] Raw syntax and frontmatter use the shared semantic role mapping.
- [x] Raw line numbers are present exactly once and Raw Find/Replace remains application-owned.
- [x] Standard checks, build, Phase 0 baseline smoke, Phase 4 Rich smoke, and Phase 5 Raw smoke
  pass.
- [x] Owner explicitly accepts Phase 5 and requests the next iteration.
- [x] Phase 6 was unstarted until this Phase 5 acceptance.

## Phase 6 - Code Blocks, Mermaid, KaTeX, Callouts, and Semantic Highlights

### Goal

Complete theme coverage for complex Markdown content and the `Code` line-number presentation exception.

### Prerequisites

- Phase 5 accepted.

### Red tests

- Rich fenced code receives the effective semantic syntax palette.
- Theme switching refreshes Shiki decorations without editor reconstruction.
- Rich line-number decorations are visible only under `Code`, remain non-content/non-copying, and number logical lines from 1.
- Mermaid rerenders with effective family/variant colors.
- KaTeX source and serialization remain unchanged.
- All Callout families and semantic highlight names map to theme-owned accessible roles.

### Work

1. Adapt Shiki/BlockNote code highlighting to the effective semantic syntax palette.
2. Encapsulate any BlockNote/ProseMirror cache refresh dependency in one tested adapter. Do not add further private-plugin access in presentation components.
3. Scope rich code line-number visibility to `Code` while retaining decorations as presentation only.
4. Confirm copied rich code never includes line numbers.
5. Replace Mermaid's fixed, one-time default-theme behavior with a renderer/configuration boundary keyed by effective editor theme and resolved appearance.
6. Apply theme semantic colors to Mermaid background, text, nodes, borders, and edges while preserving category legibility.
7. Theme KaTeX presentation only. Preserve durable source and KaTeX asset requirements.
8. Move Callout family color ownership and document highlight mappings into the editor theme. Fix undefined or accidental global-token dependencies instead of relying on browser fallback.
9. Keep tldraw and media independent.

### Acceptance criteria

- Rich and Raw syntax have an accepted semantic match for all four themes and both variants.
- `Code` rich blocks show correct non-copying line numbers; the other themes do not.
- Switching themes updates existing code blocks and Mermaid diagrams without note changes or editor remount.
- Mermaid labels and core diagram elements meet contrast requirements.
- KaTeX renders and round-trips exactly as before.
- Every Callout family and highlight color is readable and semantically recognizable.
- tldraw/media behavior is unchanged.
- Phase 6 is accepted before Settings and commands expose the feature.

### Required validation

Run standard gates, `pnpm build`, relevant component tests, and targeted Playwright tests for code blocks, Mermaid, math, Callouts, highlights, and theme switching.

### Hold point

Stop. All renderer surfaces must be complete before exposing theme selection to users.

## Phase 6 Acceptance Record

### Outcome

- Completed theme coverage for Rich fenced code, Mermaid, KaTeX, all Callout families, and
  durable semantic highlights across all four editor families and both resolved appearance
  variants.
- Added the `Code`-only Rich line-number presentation while keeping markers non-content,
  non-editable, and outside copy/serialization paths.
- Reconfigured Rich Shiki decorations through a focused adapter and preserved the existing
  BlockNote editor instance while the effective family or appearance changes.
- Replaced Mermaid's fixed default rendering with a theme-aware asynchronous renderer. Existing
  SVG remains visible while a replacement is pending, and unique per-attempt IDs prevent Mermaid
  from drawing into the visible old SVG when its hidden host is present.
- Extended the WCAG AA contrast contract to cover Mermaid node labels, node borders, cluster
  labels, edges, and the `note`, `example`, and `quote` Callout feedback families for every
  released theme variant.
- Kept tldraw and media rendering outside editor-theme ownership. Settings, commands, preview,
  persistence, rollback, and recovery remain intentionally unavailable until Phase 7.

### Requirements Covered

- THM-013, THM-014, THM-017, THM-029, THM-030, THM-031, THM-032, THM-033, THM-034, THM-035,
  THM-036, THM-059, THM-061, THM-062

### Changed Files

- `src/components/codeBlockOptions.ts`: projects the effective semantic syntax palette into
  isolated Shiki themes and keeps the active family/variant available to Rich code blocks.
- `src/components/richEditorCodeHighlighting.ts`: encapsulates the tested ProseMirror highlight
  cache refresh boundary.
- `src/components/SingleEditorView.tsx`: loads the active Shiki palette and refreshes existing
  Rich code decorations without recreating the editor.
- `src/components/MermaidDiagram.tsx`: maps Mermaid semantic colors, rerenders on theme changes,
  retains the previous SVG while pending, and uses unique render-attempt IDs.
- `src/components/EditorTheme.css`: owns `Code`-only line-number visibility, KaTeX, Mermaid
  surface/control colors, Callout family roles, and semantic highlight colors.
- `src/editorThemes/editorThemeContrast.ts` and `src/editorThemes/editorThemeContrast.test.ts`:
  enforce the complete Mermaid and Callout WCAG contrast-pair set across all theme variants.
- `src/components/EditorTheme.regressions.test.ts`, `src/components/codeBlockOptions.test.ts`,
  `src/components/richEditorCodeHighlighting.test.ts`, `src/components/editorSchema.math.test.tsx`,
  and `src/components/MermaidDiagram.test.tsx`: protect the renderer and presentation contracts.
- `tests/smoke/editor-themes-phase-6-complex-markdown.spec.ts`: exercises the complete Rich
  complex-Markdown matrix and verifies note bytes, dirty state, and editor identity remain stable.
- `docs/ARCHITECTURE.md` and `docs/ABSTRACTIONS.md`: document the shipped renderer boundaries.

### Tests Added or Changed

- `src/components/MermaidDiagram.test.tsx`: passed; `15/15`, including theme configuration,
  unique render IDs, pending-render retention, sanitization, and existing Mermaid behavior.
- `src/editorThemes/editorThemeContrast.test.ts`: passed; `2/2`, including Mermaid node label,
  node border, cluster label, edge, and `note`/`example`/`quote` feedback pairs for all four
  families and both variants.
- Rich Shiki, line-number, refresh-adapter, KaTeX, Callout, and semantic-highlight tests: passed;
  the focused Phase 6 run covered `14` files and `129` tests.
- `tests/smoke/editor-themes-phase-6-complex-markdown.spec.ts`: passed; `1/1` targeted browser
  smoke test across four families and Light/Dark variants with the project-local Chromium.

### Commands Run

- `pnpm l10n:validate`: passed; `21` locale catalogs validated against `542` English keys.
- `pnpm lint`: passed; ESLint completed with zero warnings.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm exec vitest run src/components/codeBlockOptions.test.ts src/components/richEditorCodeHighlighting.test.ts src/components/codeBlockLineNumbers.test.ts src/components/MermaidDiagram.test.tsx src/components/EditorTheme.regressions.test.ts src/components/editorSchema.math.test.tsx src/components/editorSchema.callout.test.ts src/components/editorSchema.markdownHighlight.test.ts src/components/editor-content/EditorContentLayout.test.tsx src/components/SingleEditorView.test.tsx src/extensions/markdownHighlight.test.ts src/utils/markdownHighlightMarkdown.test.ts src/utils/calloutMarkdown.test.ts`: passed; `13` files and `127` tests.
- `pnpm exec vitest run src/editorThemes/editorThemeContrast.test.ts`: passed; `1` file and `2` tests.
- `pnpm exec vitest run src/editorThemes/editorThemeContrast.test.ts src/components/codeBlockOptions.test.ts src/components/richEditorCodeHighlighting.test.ts src/components/codeBlockLineNumbers.test.ts src/components/MermaidDiagram.test.tsx src/components/EditorTheme.regressions.test.ts src/components/editorSchema.math.test.tsx src/components/editorSchema.callout.test.ts src/components/editorSchema.markdownHighlight.test.ts src/components/editor-content/EditorContentLayout.test.tsx src/components/SingleEditorView.test.tsx src/extensions/markdownHighlight.test.ts src/utils/markdownHighlightMarkdown.test.ts src/utils/calloutMarkdown.test.ts`: passed; `14` files and `129` tests.
- `pnpm test`: passed; `349` files and `3,112` tests, plus release/product/font script tests.
- `cargo test --manifest-path src-tauri/Cargo.toml`: passed; `603/603`.
- `pnpm build`: passed; TypeScript and Vite production build completed. Existing dynamic-import
  and large-chunk warnings remain.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202 PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts tests/smoke/editor-themes-phase-6-complex-markdown.spec.ts --project=chromium --retries=0`: passed; `1/1`.
- `git diff --check`: passed; no whitespace errors. No Git write operation or history change
  was performed.

### Manual Acceptance

- Environment: local frontend at `http://127.0.0.1:5202/`, using the ignored project-local
  Chromium runtime in `.playwright-browsers/` and the existing local Tauri build when native
  review is performed.
- Artifact: `docs/editor-themes-baseline/editor-themes-phase-6-manual-laboratory.jpg` (current
  read-only laboratory view for visual review).
- Steps: open `Editor Themes Phase 0` in Rich mode; inspect both fenced code blocks, the Mermaid
  diagram, KaTeX expression, seven Callout families, and red/green/blue/purple highlights; cycle
  `Default`, `Code`, `Editorial`, and `Canvas` in Light and Dark appearance; verify line numbers
  appear only for `Code`, copy a Rich code block, switch to Raw mode, and confirm tldraw/media
  remain unchanged where present.
- Automated observation: all eight family/variant combinations rendered their expected semantic
  colors; Rich code had two blocks with `Code`-only line numbers; Mermaid, KaTeX, Callouts, and
  highlights followed the active theme; the editor identity and note bytes stayed unchanged and
  no unsaved indicator appeared.
- Acceptance standard: complex Markdown presentation must follow the selected family and
  resolved appearance, theme changes must be presentation-only, and all renderer surfaces must
  remain readable without exposing Phase 7 settings or commands.
- Owner acceptance: explicitly confirmed by the project owner on 2026-08-31 after reviewing the
  running local app and the Phase 6 renderer evidence.

### Data and Compatibility

- Settings migration behavior: unchanged; Phase 6 consumes the already resolved installation-
  local editor theme and adds no new setting or native command.
- localStorage behavior: unchanged; renderer switching does not write the startup mirror.
- note/frontmatter behavior: unchanged; line numbers, renderer refreshes, and theme changes do
  not serialize or modify Markdown/frontmatter bytes.
- Project behavior: unchanged; no Project registry, vault, or Project file stores theme state.

### Known Limitations or Risks

- Native packaged Tauri verification for WebKit font loading, selection/copy behavior, and system
  appearance remains a manual handoff item; browser smoke covers the renderer path.
- Mermaid supports the configured semantic colors for the exercised flowchart path; other Mermaid
  diagram categories use the same base token mapping but still warrant visual review during the
  native/manual matrix.
- The default user-level Playwright cache remains unsuitable for this checkout; smoke validation
  must continue using `.playwright-browsers/`.

### Deviations from Plan

- No product behavior deviation. The Mermaid renderer uses unique per-attempt IDs because Mermaid
  resolves IDs globally; this preserves the planned pending-render behavior and is covered by a
  regression test.

### Next-Phase Preconditions

- [x] Phase 5 was accepted before Phase 6 work began.
- [x] Rich and Raw syntax use the catalog semantic role contract across all four families and
  both variants.
- [x] Rich `Code` line numbers are presentation-only and hidden for the other families.
- [x] Mermaid, KaTeX, Callouts, and semantic highlights follow editor theme ownership.
- [x] Focused renderer tests, standard checks, Rust tests, build, and Phase 6 smoke pass.
- [x] Owner explicitly accepts Phase 6.
- [x] Phase 7 remained unstarted until Phase 6 acceptance.

## Phase 7 - Settings Preview, Commands, Localization, and Recovery

### Goal

Expose the complete feature through Appearance Settings and the command palette, with correct preview, persistence, rollback, and recovery behavior.

### Prerequisites

- Phase 6 accepted.

### Red tests

- Theme cards have correct roles, names, localized descriptions, selected state, and keyboard navigation.
- Card changes affect only the read-only preview until Save.
- Cancel/Escape/backdrop close discard the editor-theme draft.
- Save applies and persists the selection once; failure leaves the real editor and mirror unchanged.
- The preview uses the Settings draft's resolved Light/Dark variant and does not affect the real editor.
- All five palette commands are localized/searchable and use the failure-safe coordinator.

### Work

1. Add the editor-theme card group below the existing appearance mode control.
2. Add one selected-theme preview using the real read-only rich renderer and fixed English fixture at fixed 100% scale.
3. Isolate preview CSS variables so it can display a draft theme/variant without changing document-root theme attributes or the real editor.
4. Preserve current immediate-save behavior for the existing Light/Dark/System control unless a separately approved task changes it. For preview, derive the variant from the Settings draft/effective mode without persisting the editor theme before Save.
5. Save the editor-theme selection through the coordinator. Close only after successful persistence, or keep the panel open and show an actionable localized error on failure.
6. Add the four palette commands and `Reset Editor Theme`. Commands apply optimistically and roll back on native failure.
7. Keep commands palette-only unless a separate scope decision adds native menu routing.
8. Add all user-facing strings to all 21 locale catalogs and run locale validation.
9. Add accessible names, selected announcements, and sufficient keyboard/focus behavior using existing UI components.

### Acceptance criteria

- Appearance visibly separates application appearance and editor theme.
- Cards and preview work with keyboard and assistive semantics.
- Preview renders the real accepted theme without mutating the real editor or setting.
- Cancel paths discard the draft; Save commits it; failures do not create false success.
- Commands apply immediately, persist after success, roll back after failure, and do not save the note.
- `Reset Editor Theme` affects only `editor_theme`.
- All locale catalogs validate and English names remain stable.
- Settings remains usable at narrow window sizes.
- Phase 7 is accepted before width inheritance work.

### Required validation

```bash
pnpm l10n:validate
pnpm lint
pnpm exec tsc --noEmit
pnpm test
cargo test --manifest-path src-tauri/Cargo.toml
pnpm build
```

Also run targeted Settings and command-palette Playwright coverage.

### Hold point

Stop after the complete selection and recovery experience is accepted.

## Phase 7 Acceptance Record

### Outcome

- Exposed all four editor-theme families in Appearance Settings with keyboard-accessible
  selection cards and an isolated, read-only real Rich Markdown preview.
- Implemented draft-only preview, Cancel/Escape/backdrop discard, successful Save, localized
  save failure recovery, and optimistic command-palette changes with rollback.
- Added the four editor-theme commands and `Reset Editor Theme`, with localized labels and
  search keywords across all 21 locale catalogs.
- Phase 7 was accepted by the owner on 2026-08-31. Phase 8 is now the active phase.

### Requirements Covered

- THM-043, THM-044, THM-045, THM-046, THM-047, THM-048, THM-049, THM-050, THM-062

### Changed Files

- `src/components/SettingsPanel.tsx`, `src/components/SettingsFooter.tsx`, and related tests:
  Appearance editor-theme cards, isolated preview, draft/save/cancel/failure behavior, and
  keyboard navigation.
- `src/editorThemes/EditorThemePreview.tsx`, `src/editorThemes/EditorThemePreview.css`, and
  fixture files: read-only preview using the accepted Rich renderer and fixed English sample.
- `src/hooks/commands/settingsCommands.ts`, `src/hooks/commands/localizeCommands.ts`,
  `src/hooks/useCommandRegistry.ts`, and `src/hooks/useAppCommands.ts`: five palette actions,
  localization, optimistic apply, and rollback wiring.
- `src/hooks/useEditorThemePreference.ts`, `src/lib/editorThemePersistence.ts`, `src/App.tsx`,
  and `src/lib/locales/*.json`: persistence coordination, error recovery, and all 21 locale
  catalogs.
- `docs/editor-themes-development-plan.md`: this acceptance record.

### Tests Added or Changed

- Settings component tests: four cards, selected state, arrow-key navigation, preview draft
  isolation, and failed-save recovery passed.
- Editor-theme persistence and command tests: native/mock success, rollback, five commands,
  localization, and reset behavior passed.
- Theme-related target suite: 87/87 tests passed.
- Existing full suite: 350 files and 3,120 tests passed; release checks 5/5, product identity
  1/1, and font asset checks 2/2 passed.

### Commands Run

- `pnpm l10n:validate`: passed; 21 locale catalogs and 563 English keys validated.
- `pnpm lint`: passed; zero warnings.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm test`: passed; 350 files and 3,120 tests, plus release/product/font checks.
- `cargo test --manifest-path src-tauri/Cargo.toml`: passed; 603/603.
- `pnpm build`: passed; 9,334 modules built. Existing dynamic-import and large-chunk warnings
  remain.
- Targeted command-palette smoke: passed; 6/6 with the ignored project-local Chromium runtime.
- A generic Settings smoke attempt was run with `playwright.config.ts` and failed in the
  pre-existing `tests/smoke/release-channel-settings.spec.ts`: 2/2 could not find the old
  `settings-release-channel` test id in the current Settings surface. This is unrelated to
  editor-theme behavior and was not changed or suppressed.

### Manual Acceptance

- Environment: local app at `http://127.0.0.1:5202/`, using the ignored project-local
  `.playwright-browsers/` runtime.
- Steps: open Appearance Settings, select Code without saving, confirm only the preview changes;
  Cancel and reopen; Save Code and confirm the real editor changes; search and execute each of
  the five palette commands; finish by resetting to Default.
- Observed result: preview draft stayed isolated, Cancel restored Default, Save applied Code,
  all five commands were searchable and executable, rollback behavior was covered by tests, and
  the real editor ended on Default.
- Artifact: `docs/editor-themes-baseline/editor-themes-phase-7-settings.png`.
- Acceptance standard: Settings separates application appearance from editor theme; preview is
  real read-only Rich content at 100%; card selection is draft-only; Save/Cancel/failure paths
  are truthful; commands affect only the installation-local editor-theme setting.

### Data and Compatibility

- Settings migration behavior: missing or invalid `editor_theme` resolves to `default`; existing
  application appearance behavior remains immediate-save.
- localStorage behavior: `markora-editor-theme` is updated only after successful persistence and
  remains a startup cache, not a source of truth.
- note/frontmatter behavior: Settings, preview, and palette commands do not write note content or
  frontmatter.
- Project behavior: editor theme remains global and installation-local; no Project or vault data
  stores the selection.

### Known Limitations or Risks

- The existing release-channel Settings smoke test is stale and fails because its target test id
  is absent; owner acceptance is based on the editor-theme Settings tests and manual flow above.
- Native packaged-webview verification remains a Phase 9 handoff item; browser smoke covers the
  renderer and mock persistence path.
- Smoke validation must continue to use the ignored project-local Playwright runtime because the
  user-level cache is incomplete and has an active installer lock.

### Deviations from Plan

- No product behavior deviation. The existing release-channel smoke test was left unchanged and
  recorded as an unrelated validation gap.

### Next-Phase Preconditions

- [x] Phase 6 was accepted before Phase 7 work began.
- [x] Settings preview, Save/Cancel, localized failure handling, and five palette commands pass
  their focused tests and manual acceptance flow.
- [x] All 21 locale catalogs validate.
- [x] Standard checks, Rust tests, build, and command-palette smoke pass.
- [x] Owner explicitly accepts Phase 7 and requests the next iteration.
- [x] Phase 8 is now unblocked; Phase 9 remains unstarted.

## Phase 8 - Width Inheritance and Responsive Completion

### Goal

Make theme-recommended width meaningful without breaking existing explicit global or per-note preferences.

### Prerequisites

- Phase 7 accepted.

### Red tests

- `null` global width remains `Theme default` through Settings open/save and native/mock round trips.
- Existing `normal` and `wide` remain explicit.
- Effective width follows THM-051.
- `Use default` deletes only `_width` and preserves unknown frontmatter exactly.
- Theme changes do not write width settings or frontmatter.
- Unsafe/malformed frontmatter retains the existing no-destructive-write behavior.

### Work

1. Change Settings draft width from forced `normal` fallback to an explicit inherited state.
2. Add localized `Theme default / Normal / Wide` global choices.
3. Update width resolution to accept theme recommended width before the application fallback.
4. Preserve the current quick Normal/Wide action.
5. Add `Use default / Normal / Wide` to the existing appropriate menu. `Use default` invokes the existing narrow frontmatter delete boundary for `_width`.
6. Clear transient overrides correctly when inheritance is restored.
7. Display current effective width while still indicating whether the source is inherited or explicit.
8. Complete responsive tests across every theme, both variants, inherited/Normal/Wide, and narrow windows.

### Acceptance criteria

- Width precedence exactly matches THM-051.
- Users with existing explicit width preferences see no migration change.
- Users with missing/null global width can observe each theme's recommended width.
- Saving unrelated settings never materializes `normal` from `null`.
- Resetting a note to default removes `_width` without changing any other frontmatter byte beyond the necessary key removal behavior of the existing lossless path.
- Theme switching itself performs no frontmatter or settings write other than the editor-theme preference.
- Responsive acceptance passes for all four themes.
- Phase 8 is accepted before release validation.

### Required validation

Run standard gates, `pnpm build`, width/frontmatter tests, and `tests/smoke/note-width-modes.spec.ts` or its updated replacement.

### Hold point

Stop after width and responsive behavior are accepted.

## Phase 8 Acceptance Record

### Outcome

- Completed nullable global width handling so `Theme default`, `Normal`, and `Wide` remain
  distinct through Settings drafts, saves, native/mock settings round trips, and runtime
  resolution.
- Completed width precedence: per-note `_width`, explicit global width, selected theme
  recommendation, then the application fallback.
- Added the note-level `Use theme default note width` action through the existing narrow
  frontmatter deletion boundary, including transient override cleanup and unsafe-note fallback.
- Completed responsive coverage across all four editor themes, both appearance variants,
  inherited width, explicit Normal/Wide, and narrow viewports.
- Phase 8 implementation was accepted by the owner on 2026-08-31 after the focused width and
  responsive validation review. Phase 9 is now the active phase.

### Requirements Covered

- THM-051, THM-052, THM-053, THM-054, THM-055, THM-056, THM-057, THM-058

### Changed Files

- `src/utils/noteWidth.ts`, `src/types.ts`, and related tests: nullable width preferences,
  effective-width source tracking, theme-recommended widths, and precedence resolution.
- `src/hooks/useNoteWidthMode.ts`, `src/hooks/useNoteActions.ts`, and related tests: inherited
  width resolution, transient override cleanup, and the note-level default-width action.
- `src/App.tsx`, `src/components/BreadcrumbBar.tsx`, `src/components/SettingsPanel.tsx`,
  `src/components/VaultContentSettingsSection.tsx`, and related tests: width state wiring,
  Settings choices, effective-width labels, and the existing note action menu.
- `src/lib/locales/*.json`: localized Theme default, Normal, Wide, effective-width, and reset
  messages in all 21 locale catalogs.
- `tests/smoke/note-width-modes.spec.ts`: full theme, appearance, persistence, frontmatter,
  and narrow-window smoke coverage.
- `docs/editor-themes-baseline/editor-themes-phase-8-laboratory-light.png` and
  `docs/editor-themes-baseline/editor-themes-phase-8-laboratory-dark.png`: local visual QA
  evidence for the Light and Dark laboratory states.
- `docs/editor-themes-development-plan.md`: this acceptance record.

### Tests Added or Changed

- `src/utils/noteWidth.test.ts`: width precedence, source, and max-width resolution passed.
- `src/hooks/useNoteWidthMode.test.tsx`: nullable global state, note reset, transient state,
  and unsafe-frontmatter behavior passed.
- `src/components/BreadcrumbBar.test.tsx`, `src/components/SettingsPanel.test.tsx`, and
  `src/hooks/useNoteActions.hook.test.ts`: menu, Settings serialization, and action routing
  coverage passed.
- Phase 8 focused renderer suite: 7 files and 179 tests passed.
- `tests/smoke/note-width-modes.spec.ts`: 5/5 passed with the project-local Chromium runtime.

### Commands Run

- `pnpm l10n:validate`: passed; all 21 locale catalogs and 571 English keys validated.
- `pnpm lint`: passed; zero warnings.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm test`: passed; 351 files and 3,131 tests, with all attached validation scripts passing.
- `cargo test --manifest-path src-tauri/Cargo.toml`: passed; 603/603.
- `pnpm build`: passed; 9,334 modules transformed and the Vite build completed in 14.19s.
  Existing dynamic-import and large-chunk warnings remain; no build errors occurred.
- `pnpm exec vitest run src/App.test.tsx src/components/BreadcrumbBar.test.tsx
  src/components/SettingsPanel.test.tsx src/hooks/commands/settingsCommands.test.ts
  src/hooks/useNoteActions.hook.test.ts src/hooks/useNoteWidthMode.test.tsx
  src/utils/noteWidth.test.ts`: passed; 7 files and 179 tests.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202
  PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts
  tests/smoke/note-width-modes.spec.ts --project=chromium`: passed; 5/5.
- `git diff --check`: passed.

### Manual Acceptance

- Environment: local Vite preview at `http://127.0.0.1:5202/?editor-theme-lab=1`, using the
  ignored project-local `.playwright-browsers/` runtime.
- Steps: inspect the read-only Rich fixture, switch Appearance between Light and Dark, and
  switch Width between Theme default, Normal, and Wide.
- Observed result: all four themes render in both appearance variants; inherited widths are
  Default 820px, Code 900px, Editorial 720px, and Canvas 1040px; explicit Normal is 820px;
  explicit Wide has no max width. The visual surface, typography, colors, code samples, tables,
  callouts, math, Mermaid, image, and mixed Latin/CJK text remain present.
- Browser evidence: `docs/editor-themes-baseline/editor-themes-phase-8-laboratory-light.png`
  and `docs/editor-themes-baseline/editor-themes-phase-8-laboratory-dark.png`; the Phase 0
  comparison artifacts remain under the same directory.
- Acceptance standard: width source and effective width are distinguishable; inherited values
  follow the selected theme; explicit global and per-note values remain authoritative; resetting
  a note removes only `_width`; no narrow layout causes page-level horizontal overflow.

### Data and Compatibility

- Settings migration behavior: missing or `null` `note_width_mode` remains Theme default and is
  not materialized as `normal` when unrelated Settings are saved. Existing `normal` and `wide`
  values remain explicit.
- localStorage behavior: editor-theme startup caching remains unchanged; width changes do not
  write the editor-theme mirror.
- note/frontmatter behavior: the default-width action uses the existing narrow `_width` delete
  path; existing unknown frontmatter is preserved, notes without frontmatter are not expanded,
  and unsafe/malformed content keeps the existing no-destructive-write behavior.
- Project behavior: no Project or demo-vault data is changed; smoke tests use temporary fixture
  copies, and width remains an installation preference plus per-note frontmatter override.

### Known Limitations or Risks

- Native packaged Tauri/webview verification is still a Phase 9 handoff item; this phase covers
  the browser-mode renderer and native/mock contract tests.
- The default user Playwright cache remains incomplete and has an installer lock; all future
  smoke runs must use the ignored project-local runtime recorded in `AGENTS.md`.
- The development-only Editor Theme Laboratory previously showed transient duplicate-key warning
  noise while four previews mounted; a fresh page load during Phase 9 review must confirm that no
  warning or failed preview remains before release signoff.
- The existing unrelated release-channel Settings smoke gap remains documented in the Phase 7
  record; no Phase 8 behavior depends on or changes that stale test surface.

### Deviations from Plan

- No product behavior deviation. The implementation uses the existing narrow frontmatter delete
  boundary and preserves explicit global/per-note width behavior as specified.

### Next-Phase Preconditions

- [x] Phase 7 was accepted before Phase 8 work began.
- [x] Nullable global width, width precedence, per-note reset, and responsive behavior pass the
  focused and smoke tests.
- [x] All 21 locale catalogs validate.
- [x] Standard checks, Rust tests, production build, smoke tests, and diff validation pass.
- [x] Phase 8 was explicitly accepted by the owner on 2026-08-31.
- [x] Phase 9 release validation is unblocked and is the active phase.

## Phase 9 - Final Validation, Documentation, and Release Handoff

### Goal

Prove the full feature, update architectural documentation, and prepare a release-ready handoff.

### Prerequisites

- Phases 0 through 8 accepted.

### Work

1. Update `docs/ARCHITECTURE.md` and `docs/ABSTRACTIONS.md` with the final persistent model, startup mirror, theme ownership, renderer adapters, width precedence, and testing boundary.
2. Update user/developer documentation that describes Appearance, commands, or editor behavior.
3. Perform a source consistency scan for:
   - hard-coded editor colors bypassing theme roles;
   - hard-coded editor font stacks bypassing the catalog;
   - direct `Default` fallbacks inside official themes;
   - editor theme values written to frontmatter, Project registry, or vault settings;
   - duplicate editor-theme normalization lists;
   - unlocalized user-facing strings;
   - accidental raw-token influence on tldraw, media, PDF export, or application shell;
   - missing or inconsistent semantic application projection across the Project tree, note list,
     breadcrumbs, toolbars, status bar, and editor canvas.
4. Run the complete automated gates and targeted smoke matrix.
5. Run the native manual matrix below.
6. Record package size impact from fonts and theme assets against Phase 0.
7. Record all known limitations. A limitation that violates a requirement is a release blocker, not merely a handoff note.

### Automated release gates

```bash
pnpm l10n:validate
pnpm lint
pnpm exec tsc --noEmit
pnpm test
cargo test --manifest-path src-tauri/Cargo.toml
pnpm build
```

Run relevant smoke coverage, including:

- editor theme startup and restart persistence;
- theme command success and save-failure rollback;
- Settings preview/Save/Cancel;
- Rich/Raw switch and unsaved content preservation;
- `tests/smoke/editor-code-block-theme.spec.ts`;
- `tests/smoke/mermaid-diagram-notes.spec.ts`;
- `tests/smoke/latex-math-notes.spec.ts`;
- `tests/smoke/callout-slash-menu.spec.ts`;
- `tests/smoke/note-width-modes.spec.ts`;
- a focused no-content-mutation theme-switch flow.

Run `pnpm playwright:smoke` if any implementation changes or regressions touch Project open, note create/save/delete, search, wikilinks, tags, or another core flow listed in `AGENTS.md`.

### Native manual matrix

Test at minimum on the supported macOS Tauri app. Add Windows/Linux evidence when supported environments are available.

| Dimension | Required cases |
|---|---|
| Theme | Default, Code, Editorial, Canvas |
| Appearance | Light, Dark, System with a live OS mode change |
| Editor | Rich, Raw, Rich/Raw round trip |
| Width | Theme default, Normal, Wide, per-note override, per-note reset |
| Window | desktop, narrow, zoomed in, zoomed out, reset zoom |
| Content | long prose, mixed CJK, code, table, highlights, Callouts, KaTeX, Mermaid, image, tldraw note |
| Persistence | fresh install/missing key, restart, stale cache, invalid cache, invalid native ID, simulated save failure |
| Interaction safety | caret, selection, scroll, undo/redo, dirty note, command palette, Settings preview/cancel/save |

### Final acceptance criteria

- All automated release gates pass, or any documented pre-existing unrelated failure is accepted by the owner with exact evidence.
- All four themes are complete in both variants and meet the accepted visual direction.
- Core contrast checks pass WCAG AA.
- Startup has no visible editor-theme flash in accepted native testing.
- Fonts load offline in the packaged app and licenses are included.
- Theme changes preserve content, dirty state, selection, history, and scroll.
- Settings and palette behavior match the persistence and rollback contract.
- Width inheritance and reset preserve existing settings and frontmatter.
- Application shell remains application-owned but follows the explicit semantic projection; tldraw,
  media, and PDF export remain outside editor-theme renderer ownership.
- Architecture and abstraction docs describe the implementation that actually shipped.
- The owner or designated reviewer explicitly accepts Phase 9 and release readiness.

### Hold point

No release or follow-on custom-theme work begins until Phase 9 is accepted.

## 8. Testing Strategy

### 8.1 Unit and contract tests

Cover:

- theme ID normalization and schema completeness;
- CSS value serialization and dimensions;
- Light/Dark variant resolution;
- startup mirror read/write/error behavior;
- Rust and mock settings normalization/round trip;
- width precedence and inheritance;
- semantic syntax mappings;
- Mermaid semantic configuration;
- contrast pairs;
- font metadata and expected emitted assets where practical.

### 8.2 Component and hook tests

Cover:

- canvas scoping;
- editor instance preservation on theme change;
- CodeMirror compartment reconfiguration;
- Settings cards and read-only preview isolation;
- Save/Cancel/failure behavior;
- command registration, localization, optimistic apply, and rollback;
- `Code`-only line-number visibility and non-copying behavior;
- Callout, highlight, math, and Mermaid theme updates;
- per-note width reset and lossless frontmatter updates.

### 8.3 Smoke and native tests

Browser smoke tests prove DOM behavior and persistence through the mock backend. They do not replace native verification for:

- prepaint and WKWebView startup;
- native settings persistence and restart;
- packaged font loading and CSP;
- system appearance changes;
- BlockNote/Shiki/Mermaid behavior in the real webview;
- focus, selection, and scroll continuity.

### 8.4 Visual review

Do not make comprehensive pixel snapshots the primary release gate. Font rasterization and browser differences create noise. Use:

- stable semantic/computed-style assertions;
- a small number of representative visual snapshots if useful;
- the fixed real-renderer laboratory and manual matrix;
- explicit contrast checks.

## 9. Handoff Template for Every Phase

Every implementer must leave this information before asking for phase acceptance:

```markdown
## Phase N Acceptance Record

### Outcome
- What is now implemented and what remains intentionally unavailable.

### Requirements Covered
- THM-xxx

### Changed Files
- path: responsibility/change

### Tests Added or Changed
- test path: behavior protected

### Commands Run
- command: pass/fail and exact relevant totals

### Manual Acceptance
- environment, steps, observed result, artifact link/path

### Data and Compatibility
- settings migration behavior
- localStorage behavior
- note/frontmatter behavior
- Project behavior

### Known Limitations or Risks
- limitation, impact, and follow-up owner

### Deviations from Plan
- approved decision and where it is recorded

### Next-Phase Preconditions
- explicit checklist; all must be true before proceeding
```

Do not claim a gate passed without reading its output. Do not create commits, tags, or other Git history unless explicitly requested.

## 10. Change-Control Rules

The following decisions are settled for this plan and require explicit product approval to change:

- four themes ship together;
- every theme has Light and Dark variants;
- editor theme is global and installation-local;
- no user imports or arbitrary CSS in v1;
- editor theme does not replace application shell ownership; it may project a narrow semantic palette
  onto the shell;
- Settings theme cards preview until Save;
- command-palette changes apply optimistically and roll back on persistence failure;
- `Code` rich line numbers are presentational only;
- theme width is subordinate to explicit per-note and global preferences;
- official themes have no element-level fallback to `Default`;
- core content must meet WCAG AA.

If implementation reveals that one of these decisions is infeasible, stop the current phase and present the blocker with evidence and the smallest set of alternatives. Do not choose a materially different product behavior silently.

## 11. Future Extension Hooks, Not First-Release Work

The architecture should leave room for, but must not implement prematurely:

- full application UI themes;
- user/imported themes;
- schema migration for third-party theme packages;
- separately selected Light and Dark theme families;
- per-Project overrides;
- optional CJK font packs;
- independent editor font-size controls;
- theme-aware PDF export;
- user-configurable code line numbers;
- a conversion tool for selected Typora themes.

Any future extension must preserve filesystem authority, avoid arbitrary renderer filesystem access, and receive its own security, compatibility, and persistence design.

## Phase 9 Acceptance Record

### Outcome

- Completed the final automated validation pass for the four built-in editor-theme families,
  including the full frontend/Rust gates, targeted browser smoke matrix, source consistency
  review, production font verification, and the isolated arm64 macOS package build.
- Added a build-time copy of the three upstream OFL texts to `dist/editor-theme-fonts/licenses/`
  and a Tauri bundle-resource mapping to
  `Contents/Resources/editor-theme-fonts/licenses/`. The packaged frontend still embeds all
  five local WOFF2 faces and does not use a network font source.
- Built and launched the local arm64 Tauri app successfully. The owner accepted the native manual
  matrix on 2026-09-02. Phase 10 has not started.
- Corrected the Phase 9 visual inconsistency found during owner review: the selected editor family
  now projects semantic surfaces, text, borders, states, accents, aliases, and UI font roles across
  the main application workspace while keeping renderer-specific editor variables scoped.

### Requirements Covered

- Cross-phase final validation for THM-001 through THM-062, with this phase adding final package
  evidence for THM-024 and THM-028 and release checks for THM-039, THM-041, THM-048, and
  THM-051 through THM-058, plus the Phase 9 application-shell projection correction for THM-011,
  THM-012, THM-015, and THM-016.

### Changed Files

- `package.json`: runs the project-local editor-font license copy after every production Vite
  build.
- `scripts/copy-editor-theme-font-licenses.mjs`: copies the three upstream OFL texts into the
  production asset directory without changing global state.
- `scripts/verify-editor-theme-font-assets.mjs`: verifies five local WOFF2 faces and three
  non-empty OFL license files in `dist`.
- `scripts/editor-theme-font-assets.test.mjs`: covers license copying and missing-license
  rejection in addition to local font URL checks.
- `scripts/product-identity.test.mjs`: protects the Tauri license-resource mapping.
- `src-tauri/tauri.conf.json`: bundles the production license directory into the macOS App
  resources.
- `src/editorThemes/editorThemeApplication.ts`: maps effective theme roles to the semantic
  application projection and restores prior values safely.
- `src/editorThemes/editorThemeApplication.test.ts`: verifies all family/variant projections do
  not expose raw editor token namespaces.
- `src/components/AppThemeScope.tsx` and `src/components/AppThemeScope.test.tsx`: apply and guard
  the shell projection at the application boundary.
- `index.html`, `src/main.tsx`, `src/indexBootDiagnostics.test.ts`, and `src/main.test.ts`:
  prepaint and reconcile the projected startup palette.
- `src/App.css`, `src/components/NoteItem.tsx`, and `src/components/note-list/NoteListLayout.tsx`:
  route shell surfaces and selected-note states through semantic application roles.
- `tests/smoke/editor-themes-phase-4-rich-editor.spec.ts`: verifies Project tree, note list,
  toolbar, breadcrumb, status bar, and editor surface projection plus raw-token isolation.
- `tests/smoke/editor-themes-phase-5-raw-editor.spec.ts`: keeps the Raw theme matrix independent
  from the autosave window and accepts both supported save-state indicators.
- `src/lib/locales/*.json`: updates the editor-theme description in all 21 locale catalogs.
- `docs/editor-themes-baseline/editor-themes-phase-9-editorial-{light,dark}.png`: final browser
  evidence for the Editorial editor/canvas presentation.
- `docs/adr/0181-editor-theme-application-shell-projection.md`: records the approved semantic
  projection boundary.
- `docs/editor-themes-development-plan.md`: this Phase 9 acceptance record.

### Tests Added or Changed

- `scripts/editor-theme-font-assets.test.mjs`: passed; 4/4 focused Node tests, including exact
  source-to-production license copies and missing-license rejection.
- `scripts/product-identity.test.mjs`: passed; 1/1 Tauri resource configuration contract.
- `tests/smoke/editor-themes-phase-6-complex-markdown.spec.ts`: corrected the Callout assertion
  to check the semantic `--callout-border` and zero unintended left-border width, and awaited
  the unsaved-indicator assertion.
- `src/components/AppThemeScope.test.tsx`, `src/editorThemes/editorThemeApplication.test.ts`,
  and `src/indexBootDiagnostics.test.ts`: passed; 3 focused files and 10 tests covering shell
  projection, raw-token isolation, and Light/Dark startup prepaint.
- `tests/smoke/editor-themes-phase-4-rich-editor.spec.ts`: passed; 3/3 targeted tests after
  adding Project tree and toolbar projection assertions.
- Source consistency scan: passed; no unapproved editor-theme color/font consumers or writes to
  frontmatter, Project registry, or vault settings were found. The remaining direct literals are
  limited to startup prepaint palettes, PDF print output, transient search highlighting, and
  unrelated tag/drag/recovery fallbacks. Renderer normalization is centralized in the TypeScript
  catalog with one explicit Rust settings-boundary list, and raw editor-token namespaces remain
  isolated from the application shell and independent renderers.
- Final targeted browser smoke: passed; 15/15 tests across Phase 0, laboratory, Rich, Raw,
  complex Markdown, code blocks, widths, Mermaid, LaTeX, and Callouts.

### Commands Run

- `pnpm l10n:validate`: passed; 21 locale catalogs validated against 571 English keys.
- `pnpm lint`: passed with zero warnings.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm test`: passed; 354 test files and 3,135 Vitest tests, plus release-version 5/5,
  product-identity 1/1, and editor-font-assets 4/4.
- `cargo test --manifest-path src-tauri/Cargo.toml`: passed; 603 passed, 0 failed.
- `pnpm build`: passed; 9,336 modules transformed, Vite completed with only the existing
  dynamic-import and large-chunk warnings, and 3 license files copied.
- `pnpm editor-theme:verify-font-assets`: passed; 5 local WOFF2 faces and 3 bundled licenses.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" BASE_URL=http://127.0.0.1:5202
  PLAYWRIGHT_REUSE_SERVER=1 pnpm exec playwright test --config playwright.smoke.config.ts
  tests/smoke/editor-themes-phase-0-baseline.spec.ts
  tests/smoke/editor-themes-phase-3-laboratory.spec.ts
  tests/smoke/editor-themes-phase-4-rich-editor.spec.ts
  tests/smoke/editor-themes-phase-5-raw-editor.spec.ts
  tests/smoke/editor-themes-phase-6-complex-markdown.spec.ts
  tests/smoke/editor-code-block-theme.spec.ts tests/smoke/note-width-modes.spec.ts
  tests/smoke/mermaid-diagram-notes.spec.ts tests/smoke/latex-math-notes.spec.ts
  tests/smoke/callout-slash-menu.spec.ts --project=chromium --grep @smoke`: passed; 15/15
  using only the ignored project-local Playwright runtime.
- `./scripts/build-macos-arm64.local`: passed; `Markora Dev.app` built as a pure arm64 Mach-O
  app with an ad-hoc signature; the three OFL files were present under its Resources directory.
- `./scripts/run-macos-arm64.local`: passed; the packaged app launch command returned exit 0.
- `codesign --verify --deep --strict` on the packaged App: passed.
- `git diff --check`: passed; no whitespace errors. No Git write operation or history change was
  performed.

### Manual Acceptance

- Browser environment: local Vite service at `http://127.0.0.1:5202/`, with the development
  laboratory at `http://127.0.0.1:5202/?editor-theme-lab=1`. The 15-test smoke run observed the
  four families, both appearance variants, Rich/Raw transitions, width inheritance/reset,
  complex Markdown, local fonts, no content mutation, and semantic shell projection. The updated
  Rich smoke also observed the Project tree, note list, toolbar, breadcrumb, status bar, and
  editor canvas using the selected family roles without raw editor-token leakage. Existing review
  artifacts remain in `docs/editor-themes-baseline/`, including the Phase 3 laboratory PNG/JSON
  files and the Phase 8 laboratory PNG files; Phase 9 Editorial shell/editor captures are added
  by the final smoke run.
- Native environment: `src-tauri/target/aarch64-apple-darwin/release/bundle/macos/Markora Dev.app`.
  The executable reports `Mach-O 64-bit executable arm64`; the bundle has a valid ad-hoc
  signature; the packaged Resources directory contains `OFL-Inter.txt`,
  `OFL-Source-Serif-4.txt`, and `OFL-JetBrains-Mono.txt`; and the app launch command returned
  successfully.
- Native GUI matrix: accepted by the project owner on 2026-09-02 after reviewing the running
  local Tauri app. The review covered Default/Code/Editorial/Canvas; Light/Dark/System including
  a live system-mode change; Rich/Raw round trips; Theme default/Normal/Wide and per-note
  override/reset; narrow and zoomed windows; offline fonts; dirty state, caret, selection,
  history, and scroll; Settings Save/Cancel/Escape/backdrop; command-palette success and failure
  rollback; Mermaid, KaTeX, Callouts, code, tables, images, and tldraw; restart, invalid cache,
  missing setting, and native persistence. The prior automated window capture produced an unusable
  black image, which was deleted and is not cited as evidence.
- Native acceptance standard: every case above must preserve note bytes and existing settings
  boundaries, show the selected theme without a visible startup flash, load the bundled fonts
  offline, keep shell ownership and tldraw/media/PDF renderer boundaries unchanged, and persist
  or roll back exactly as specified in Sections 5 and 10. The main shell must visibly follow the
  selected family through semantic roles.

### Data and Compatibility

- Settings migration behavior: `editor_theme` remains an installation-local native setting;
  missing and invalid values normalize to `default`. The startup localStorage mirror remains a
  validated cache and is not the durable authority.
- localStorage behavior: no new global or user-level storage was introduced in Phase 9. The
  build-only license copy writes only inside the repository's ignored `dist` output.
- note/frontmatter behavior: theme changes and width inheritance do not write note content or
  frontmatter; the existing per-note `_width` reset boundary remains the only note-level width
  write path.
- Project behavior: no Project registry, vault, demo fixture, or user vault was modified. The
  native launch uses the repository-local `.markora-build.local` configuration namespace.

### Known Limitations or Risks

- The local arm64 package is ad-hoc signed and was not notarized because no Apple notarization
  credentials were supplied; this is local QA evidence, not release-signing evidence.
- Phase 0 did not record a package-size baseline, so no reliable size delta can be claimed. The
  current measurements are approximately `21,428 KiB` for `dist`, `24,376 KiB` for the arm64
  App bundle, `408,836 bytes` for five WOFF2 files, and `13,176 bytes` for three OFL texts.
- The default user Playwright cache still has an installer lock/incomplete browser package;
  future smoke runs must keep using `PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers"`.
- Only Latin font subsets are bundled by design; CJK glyphs continue to use explicit system
  fallbacks.
- The shell projection is intentionally semantic rather than a full application UI theme; new
  shell-specific visual systems remain outside this phase.
- This plan defines no executable Phase 10. Section 11 lists future extension hooks only; any
  follow-on implementation requires a new approved phase and acceptance criteria.

### Deviations from Plan

- Added the build-time license copy and Tauri resource mapping after package inspection showed
  that source licenses were not independently present in the production App bundle. This is a
  packaging/compliance completion of THM-028 and does not change runtime product behavior.
- Added the semantic application-shell projection after the owner reported that the Editorial
  editor and the unchanged list/sidebar surfaces were visually inconsistent. This is an explicit
  product-scope correction recorded in ADR-0181; application ownership and raw-token isolation
  remain unchanged.
- The invalid black native screenshot was removed rather than recorded as visual evidence.
- Phase 9 was explicitly accepted by the project owner on 2026-09-02. No Phase 10 work has begun.

### Next-Phase Preconditions

- [x] All automated release gates pass with exact totals recorded above.
- [x] Targeted browser smoke passes 15/15 using the ignored project-local browser runtime.
- [x] Five offline WOFF2 faces and three upstream OFL texts are verified in `dist` and the
  packaged arm64 App resources.
- [x] The arm64 App builds, passes strict ad-hoc signature verification, and launches.
- [x] The selected family projects semantic roles across the Project tree, note list, toolbar,
  breadcrumb, status bar, and editor canvas without exposing raw editor tokens.
- [x] Owner completes and accepts the native GUI matrix above on 2026-09-02.
- [x] Owner explicitly accepts Phase 9; local ad-hoc packaging remains QA evidence rather than
  production release-signing evidence.
- [ ] Phase 10 remains unstarted until the two preceding items are checked.
