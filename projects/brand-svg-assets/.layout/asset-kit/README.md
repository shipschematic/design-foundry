# SVG Asset Kit

Builds `assets/**/*.svg` once per Token Motion brand. Inputs are authored
geometry; outputs are standalone SVGs with concrete brand colors.

```text
assets/                 canonical SVG sources
.layout/asset-kit/
  paint-roles.json      five semantic illustration roles
  scripts/paint.mjs     color parsing, role inference, markup rewrite
  scripts/ingest.mjs    foreign SVG -> canonical source + review map
  scripts/render-svg.mjs
  scripts/validate.ts
  scripts/gallery.mjs  local preview server for gallery.html
  styles/               generated theme CSS + aliases
  tokens/               Token Motion brand tokens
generated/<brand>/      compiled SVG output (Git-ignored)
```

## Commands

```bash
npm install
npm run build:assets
npm run validate:assets
npm test
npm run typecheck
npm run gallery
```

## Manifest contract
`generated/manifest.json` drives the gallery. It contains:

- `categories`: pack IDs and display labels, derived from `assets/<pack>/`.
- `brands`: brand ID, display name, accent, background, light and dark
  surfaces, and the resolved role palette.
- `items`: asset ID, brand, category, source path, and generated SVG path.

Each brand role contains a label, description, and generated color. The gallery
reads this file at runtime, so brands, categories, and roles are not hardcoded.

## How coloring works

1. `build:assets` compiles `themes.generated.css` from the copied tokens.
2. `render-svg.mjs` swaps the five raw palette colors for `var(--brand-*)`
   **in memory only**.
3. Chrome resolves those vars using `themes.generated.css` + `global.css`.
4. The original SVG DOM is serialized. `width`, `height`, and `viewBox` are
   preserved. No `dom-to-svg` geometry rewrite.

Raw color → legacy brand var:

| Role | Raw color | CSS variable |
| --- | --- | --- |
| `ink` | `#432818` | `--brand-espresso` |
| `body` | `#EFE3D2` | `--brand-wheat` |
| `accent` | `#BB9457` | `--brand-harvest` |
| `midtone` | `#99582A` | `--brand-rust` |
| `shadow` | `#6F1D1B` | `--brand-maroon` |

`global.css` maps those aliases onto semantic vars. Do not add another layer.
The role contract lives in `paint-roles.json`; the legacy var names are kept so
existing art and token aliases keep working.

## Add a raw SVG

Drop the file in `assets/<pack>/`, then run `npm run build:assets`. No source
editing needed if it uses the five canonical colors.

## Ingest a foreign SVG

Use the ingest command when the source is not ours or does not use the canonical
palette:

```bash
npm run ingest -- path/to/foreign.svg
npm run ingest -- path/to/foreign.svg --dry-run
npm run ingest -- --map assets/imported/<name>.roles.json
```

The first run preserves the original, writes a normalized five-color SVG, and
writes `roles.json` for review. Correct a role in that file and reapply it.
Inference is a suggestion, not a guarantee. A build writes a preview, but
`validate:assets` fails until the map has `"reviewed": true`; reapplying a map
resets that flag.

Ingest rejects alpha paint, `var(...)`, out-of-gamut colors, and unsupported
color functions. Flatten those in the source rather than losing transparency
silently. The normalized copy is the only imported file that enters the build;
`*.source.svg` is skipped. `--force` replaces the canonical asset and map but
never overwrites a changed preserved source.

## Validation

`validate:assets` fails if:

- a canonical source contains `var(--brand-*)` or an unknown palette color;
- generated output contains unresolved `var(--...)`, `color(srgb ...)`, or
  leaked `=&quot;` attributes;
- generated `width`, `height`, or `viewBox` differs from the source;
- a generated file has duplicate IDs or an unknown brand folder.
