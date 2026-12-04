# Brand SVG assets

Turn SVG artwork into multiple brand palettes, then preview and tweak the
generated output in the browser.

## Add assets

Put each SVG under `assets/<pack>/`. The folder name becomes the gallery
category. Add a new pack and it appears after the next build; no gallery code
changes.

`assets/` is local input. `generated/` is local build output. Both are ignored
by Git.

## SVG structure

- Use a normal SVG with a `viewBox`.
- Keep `width` and `height` if generated files should preserve them.
- Do not use external images, scripts, fonts, or CSS variables.
- Color solid paints with the five generic role colors:

| Role | Color | Use |
| --- | --- | --- |
| `ink` | `#432818` | Outlines, darkest fills |
| `body` | `#EFE3D2` | Light fills and bodies |
| `accent` | `#BB9457` | Highlights |
| `midtone` | `#99582A` | Secondary surfaces |
| `shadow` | `#6F1D1B` | Depth and emphasis |

The build replaces each role with the active brand's color.

If an SVG uses other colors, import it:

```bash
npm run ingest -- path/to/file.svg
```

Ingest maps each color to the nearest role and writes a review map under
`assets/imported/`. Review the result, set `"reviewed": true` in the map, then
build.

## Build and preview

```bash
npm install
npm run build:assets
npm run gallery
```

Open `http://127.0.0.1:3010`. The build uses headless Chrome; set
`PUPPETEER_EXECUTABLE_PATH` if Puppeteer cannot find it.

The gallery reads `generated/manifest.json`. Brands, category labels, palette
roles, and SVG paths all come from that file, so new generated output is listed
without editing the gallery.

## Checks

```bash
npm run validate:assets
npm test
npm run typecheck
```

Build internals: `.layout/asset-kit/README.md`.
