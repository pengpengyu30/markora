---
type: ADR
id: "0180"
title: "App-owned editor theme families"
status: active
date: 2026-08-30
---

## Context

Tolaria has an application-shell appearance setting with `light`, `dark`, and `system`
values, while the editor currently has one presentation. The editor-theme work needs to
add four app-owned theme families without turning application appearance into an editor
theme selector or allowing presentation choices to become Project or note data.

The current Rich and Raw editors also have different rendering engines and different
presentation boundaries. A durable contract is required before either renderer is changed.

## Decision

Define editor presentation as the combination of an installation-local editor theme family
and the resolved application appearance variant:

```text
Settings.theme_mode = light | dark | system
        |
        v
resolved appearance = light | dark
        +
Settings.editor_theme = default | code | editorial | canvas
        |
        v
effective editor theme = family + resolved appearance
```

The first release has exactly four stable, app-owned family IDs: `default`, `code`,
`editorial`, and `canvas`. Every family supplies a complete `light` and `dark` variant in
a typed, declarative, schema-versioned token contract. Official themes do not fall back to
another family for missing tokens. Unknown or removed persisted IDs normalize to `default`.

The native `Settings.editor_theme` value is the durable authority and is global to the
installation. A separately validated localStorage mirror is only a startup rendering cache;
it may set a `data-editor-theme` identity before React mounts, but it does not replace native
settings or widen `data-theme` beyond the resolved `light` and `dark` values. Cache failures
must not block startup, and native settings reconcile stale cache values after loading.

The theme contract is scoped to the central editor canvas and is shared by Rich and Raw
Markdown presentation. Application-shell surfaces and interactions remain application-owned.
Themes cannot be arbitrary CSS, imported or user-authored definitions, Project settings,
note frontmatter, or vault data. Theme changes are presentational and must not serialize a
note, change its bytes or dirty state, remount either editor, or alter undo, selection, caret,
or scroll state.

Width resolution follows this precedence:

```text
explicit per-note `_width`
> explicit global `note_width_mode`
> selected theme recommended width
> application fallback width
```

Changing an editor theme never writes or deletes `_width` and never changes the global width
preference.

## Options considered

- **Use application-level CSS variables for all editor tokens**: rejected because it would
  make editor presentation leak into shell surfaces and dialogs.
- **Maintain independent Rich and Raw theme catalogs**: rejected because the two renderers
  need one family/variant contract and one semantic syntax vocabulary, with adapters only at
  their engine boundaries.
- **Store the selected family in Project files or note frontmatter**: rejected because the
  first release is global and installation-local, and presentation must not alter filesystem
  data.
- **Fill omitted official tokens from `default`**: rejected because a complete official theme
  must be validated as a complete set before it can ship.
- **Reuse ADR-0179 for this decision**: rejected because the current ADR index already
  reserves 0179 for a separate writable-app-config decision; this record uses the next
  monotonic ID, 0180.

## Consequences

- `data-theme` continues to mean only resolved application appearance, while
  `data-editor-theme` identifies the selected editor family.
- The theme catalog and normalization/storage helpers can be tested without React, and Rich,
  Raw, Shiki, Mermaid, KaTeX, Callout, and embedded-content adapters can consume the same
  effective family/variant boundary.
- Settings preview and command-palette persistence can be implemented without adding any
  theme fields to Projects, notes, frontmatter, or vault settings.
- The `default` family remains the visual regression baseline. Material changes to a theme's
  purpose, font, density, or color identity require a new family ID.
- The complete four-family matrix must be reviewed before runtime selection is exposed; an
  unfinished family is not a valid release fallback.

## Re-evaluation trigger

Revisit this decision if the product introduces user-authored themes, separately selected
Light and Dark families, Project or note overrides, or theme-aware PDF export. Each extension
requires its own persistence, security, compatibility, and renderer-boundary review.
