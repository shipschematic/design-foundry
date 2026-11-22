# Brand SVG assets

A brand-aware SVG asset factory. Canonical sources live in `assets/`; brand
output lives in `generated/`.

> `assets/` is local input data and is ignored by Git. A clone does not include
> it; restore the canonical SVGs before running `build:assets` or
> `validate:assets`.

The build never draws new artwork. It applies the two Token Motion brand
palettes to authored SVG geometry and writes standalone files:

- `generated/brand-videos/` — espresso / harvest / rust / maroon / wheat.
- `generated/brand-scenes/` — black / white / cyan / yellow / red.

## Commands

```bash
npm install
npm run build:assets     # tokens + every SVG × every brand
npm run validate:assets  # palette, geometry, IDs, unresolved colors
npm test                 # ingest + paint engine tests
npm run typecheck        # asset-kit TypeScript
```

The build launches Chrome. If Puppeteer's browser download is unavailable,
set `PUPPETEER_EXECUTABLE_PATH=/path/to/chrome`.

Themes come from Token Motion. The build loads `themes.generated.css` and
`global.css` in Chrome, resolves `--brand-*` variables, serializes the original
SVG DOM, and runs SVGO. Geometry, `width`, `height`, and `viewBox` are preserved.

Source layout:

- `assets/robot/` — robot mascot pose sources.
- `assets/props/` — prop sources.
- `assets/concept-diagrams/` — Rough.js concept diagram sources.
- `assets/imported/` — foreign SVGs normalized by the ingest command.
- `.layout/asset-kit/` — tokens, CSS aliases, and build scripts.

## Known SVG: exact mode

Add or edit a canonical SVG under `assets/<pack>/`, then run
`npm run build:assets`. Canonical art uses the five roles in
`.layout/asset-kit/paint-roles.json`:

| Role | Color | Use |
| --- | --- | --- |
| `ink` | `#432818` | Outlines, darkest fills |
| `body` | `#EFE3D2` | Ivory body fill |
| `accent` | `#BB9457` | Gold accents |
| `midtone` | `#99582A` | Warm secondary surfaces |
| `shadow` | `#6F1D1B` | Maroon depth and emphasis |

An unknown raw color fails validation. The source is the exact contract; the
brand layer resolves it later.

## Foreign SVG: ingest mode

Drop an SVG you do not own into the ingest command:

```bash
npm run ingest -- path/to/foreign.svg
npm run ingest -- path/to/foreign.svg --name dashboard
npm run ingest -- path/to/foreign.svg --dry-run
```

Ingest writes:

```text
assets/imported/<name>.source.svg   original, never edited
assets/imported/<name>.svg          canonical 5-color source
assets/imported/<name>.roles.json   original color -> role map (reviewed: false)
```

The role map is the review surface. Ingest infers roles from lightness and
chroma; it does not silently claim the result is correct. A build still writes
a preview, but `validate:assets` fails until you inspect the generated image
and set `"reviewed": true` in the map. Edit a role, then reapply the map:

```bash
npm run ingest -- --map assets/imported/<name>.roles.json
npm run build:assets
# preview: generated/brand-videos/imported/<name>.svg
#          generated/brand-scenes/imported/<name>.svg
```

`*.source.svg` files are excluded from the build and validation. Only the
normalized `<name>.svg` enters the brand pipeline. `--force` replaces the
canonical asset and map, but refuses to overwrite a changed preserved source;
reuse a different `--name` if the input changed.

Limits: alpha paint, unresolved CSS variables, and vendor-specific color
functions are rejected rather than flattened. Preserve the source license and
attribution; ingest does not grant rights to rebrand third-party artwork.

Full details: `.layout/asset-kit/README.md`.

New artwork: follow the existing pack style. The same build and validation
apply.
