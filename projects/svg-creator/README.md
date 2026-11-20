# SVG assets

Canonical sources live in `assets/` with their original raw colors.
Generated brand output lives in `generated/`.

```bash
npm install
npm run build:assets
npm run validate:assets
```

Themes come from `Design-vault/token-motion`. No theme or palette is defined
here. The build loads your `themes.generated.css` and `global.css` in Chrome,
resolves your `--brand-*` vars, then serializes the original SVG structure:

- `generated/brand-videos/` — espresso / harvest / rust / maroon / wheat.
- `generated/brand-scenes/` — black / white / cyan / yellow / red.

Source layout:

- `assets/robot/` — robot mascot pose sources.
- `assets/props/` — prop sources.
- `assets/concept-diagrams/` — rough.js concept diagram sources.
- `.layout/asset-kit/` — copied tokens, CSS aliases, and build scripts.

Add a new raw SVG under `assets/<pack>/`, then run `npm run build:assets`.
Sources are never edited in place.

Full details: `.layout/asset-kit/README.md`.

New artwork: load the `svg-asset-author` skill. It teaches the pack style and runs the same build.
