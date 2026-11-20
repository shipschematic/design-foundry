# Style rules

Source of truth: existing files in `assets/`. Read examples before drawing.

## Raw palette

Use only these five hexes in `assets/`:

| Hex | Role |
| --- | --- |
| `#432818` | espresso line / ink |
| `#6F1D1B` | maroon depth / CTA |
| `#99582A` | rust secondary |
| `#BB9457` | harvest accent |
| `#EFE3D2` | wheat fill / light |

The build swaps these to `brand-videos` and `brand-scenes` colors. Never write theme-only colors such as cyan, black, or white into a raw source.

## Packs

- `robot`: root `viewBox="0 0 440 440"`, `width="440"`, `height="440"`. Outlines use `#432818`, stroke width about `4.2`, round caps and joins. Rig groups carry `id`, `style="transform-origin: ..."` and XML-safe comments. Hatching lives in `<defs>` patterns.
- `props`: root `viewBox="0 0 200 200"`, `width="200"`, `height="200"`. Same drawing language as `robot`, smaller stage.
- `concept-diagrams`: rough.js hand-drawn look. Start with `<?xml version="1.0" encoding="UTF-8"?>`. Root `viewBox` matches intrinsic size. Use thin espresso strokes around `1.6`, often doubled with slight path offsets. Sparse palette fills. No rig comments.

## Geometry

Preserve root `width`, `height`, and `viewBox` exactly. Keep element `id` values unique. Transform groups stay in place. XML comment bodies contain no `--`.
