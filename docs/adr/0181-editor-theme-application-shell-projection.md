---
type: ADR
id: "0181"
title: "Editor theme semantic projection across the application shell"
status: active
date: 2026-09-02
---

# ADR-0181: Editor theme semantic projection across the application shell

## Context

ADR-0180 established four installation-local editor theme families and scoped their
complete token catalog to the central Rich/Raw editor surface. During Phase 9 visual
review, the owner observed that an `Editorial` canvas beside the unchanged Project tree,
note list, breadcrumbs, toolbar, and status bar looked like two unrelated products. The
editor family therefore needs a controlled application-surface projection while retaining
the application shell's interaction ownership.

The projection must not turn the shell into a consumer of the complete editor token set.
Raw editor tokens include renderer-specific typography, syntax, Mermaid, Callout, and
embedded-control details that are not appropriate for every application surface. It must
also remain possible for tldraw, media previews, and PDF export to keep their own visual
models.

## Decision

Keep the editor theme family and application appearance mode as separate persisted
settings. Resolve them into one effective family/variant, then project a deliberately
small semantic role set onto the application shell:

```text
installation editor_theme + resolved data-theme
                 |
                 v
       effective editor family/variant
                 |
                 +--> complete --editor-theme-* tokens -> Rich/Raw editor scope
                 |
                 +--> semantic app roles -> application shell
```

`AppThemeScope` owns the shell projection. The projection includes application surfaces,
text, borders, interaction states, accents, shadcn-compatible aliases, and the catalog's
UI font role. The sidebar/project tree, note list, tabs, breadcrumbs, toolbars, status bar,
Settings, menus, and dialogs consume those application roles. The projection is semantic:
the shell never receives the complete `--editor-theme-*`, `--editor-*`, `--colors-*`, or
`--headings-*` token namespaces.

`index.html` prepaints a small equivalent palette before React mounts. `main.tsx` and
`AppThemeScope` reconcile the complete semantic application role set after startup and
when either the resolved appearance or editor family changes. `data-theme` remains the
resolved `light`/`dark` application appearance attribute; `data-editor-theme` remains the
validated family identity.

The central `editor-theme-scope` remains the owner of editor-specific typography and
renderer tokens. Tldraw, media previews, and PDF export remain outside editor-theme
renderer ownership and must continue to use their existing visual models or export rules.

## Alternatives considered

- **Keep the shell completely independent**: rejected because the resulting mixed visual
  language makes a selected theme incomplete and was rejected during owner review.
- **Put the full editor catalog on the document root**: rejected because renderer-specific
  tokens would leak into menus, dialogs, and unrelated embedded surfaces.
- **Create a second application-theme catalog**: rejected for this scope because it would
  duplicate the four family definitions. The projection is a narrow adapter over existing
  semantic roles; a future full application UI theme system requires a separate decision.

## Consequences

- Selecting a family updates the visible shell identity as well as the Rich/Raw editor,
  without changing the installation-local persistence contract.
- Existing application controls remain application-owned and continue to use shadcn/app
  semantic roles rather than editor implementation details.
- The startup mirror must keep palette values in parity with the runtime projection for all
  four families and both resolved appearance variants.
- Tests must cover shell projection, raw-token isolation, startup prepaint, and the existing
  content/state-preservation behavior.

## Re-evaluation trigger

Revisit this decision if the product introduces user-authored themes, separately selected
Light and Dark families, per-Project or per-note overrides, a full application UI theme
catalog, or theme-aware PDF export.
