# Design Tokens

Copied from `Design-vault/token-motion` so SVG output uses the same two brands.

Source of truth for brand tokens. Compiled to CSS at build time. Not served at runtime.

## Why here, not `public/`

- `public/` is copied verbatim and served to browsers. Token files are build inputs, not runtime assets.
- `tokens/` is versioned source, importable by the build, and published in the package `files` list.
- `.layout/` is reserved for future kit work and is not an input to this repo.

## Layout

```
tokens/
  brands/
    brand-scenes/
      kit.json      brand metadata (name, version, aesthetic)
      tokens.json   DTCG token data (canonical)
      tokens.css    reference CSS vars (human reference, not imported)
      DESIGN.md     brand rules
    brand-videos/
      ...
```

One directory per brand. Directory name is the brand id used by `data-brand`.

## Rules

1. `tokens.json` is canonical. `tokens.css` is a reference dump, never imported by app code.
2. Components read semantic CSS custom properties, never raw kit names and never hex.
3. Adding a brand means adding `tokens/brands/<id>/` plus a mapping into the semantic contract.
4. Do not edit generated files (`styles/themes.generated.css` or `theme/brands.generated.ts`). Regenerate from tokens.

## Build

```bash
npm run tokens   # compiles tokens/brands/* into CSS + TypeScript
```

Outputs:

- `styles/themes.generated.css` — one `[data-brand="<id>"]` block per kit. The default brand (kit.json `default: true`, else the first id) also sets `:root`.
- `theme/brands.generated.ts` — `BrandId`, `DEFAULT_BRAND`, `BRANDS`, `BRAND_IDS`, `isBrandId`.

`npm run dev` and `npm run build` run this step first.

## Runtime switching

```ts
import {
  applyBrand,
  initBrand,
  onBrandChange,
} from "@shipblueprint/scene-kit/theme";

initBrand(); // persisted brand, or the default
applyBrand("brand-videos"); // sets <html data-brand> and persists
onBrandChange(({ id }) => {
  // re-init canvas/SVG visuals that read resolved colors imperatively
});
```

`data-brand` on `<html>` re-points every semantic custom property, so CSS-driven
surfaces, type, borders, and shadows switch without a reload. The demo site adds
the toggle in `src/main.ts` and re-opens the active demo on change so GSAP-based
components re-read colors.

## Adding a brand

1. Create `tokens/brands/<id>/`.
2. Add `kit.json`, `tokens.json`, and `DESIGN.md`.
3. Map kit values onto the semantic contract (see `tokens/semantic.json`).
4. Run the token build.

## Semantic contract

`tokens/semantic.json` lists the slots every brand must provide. Slots marked
`required: false` have a fallback, so a small kit can derive missing surfaces,
borders, or states from the values it does have.

`segment-1` … `segment-5` are flat color slots for ordered data (context bar
segments, annotation pills). Brands supply their own sequence; they must stay
distinct hues when the brand identity depends on it.

`brand-scenes` is derived from `archived/context-window` (monochrome + rainbow
segments). `brand-videos` is the incumbent espresso/gold identity and is the
default (`kit.json` sets `default: true`). The supplied `.layout` kits repeated
the gold palette, so they were not usable as-is for a visible switch.
