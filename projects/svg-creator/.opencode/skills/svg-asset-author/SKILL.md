---
name: SVG Asset Author
description: Create new raw SVG assets in the robot, props, or concept-diagram style and emit both brand variants. Use when asked to add, draw, design, or generate an SVG in this repo.
---

# SVG Asset Author

Create one raw source. The build makes both brands.

## Steps

1. Name the target pack: `robot`, `props`, or `concept-diagrams`. Ask the user if unclear.
   Completion criterion: pack named.

2. Read `references/style-rules.md`, then open the two closest existing SVGs in `assets/<pack>/`.
   Completion criterion: three conventions from those examples are in your plan.

3. Write `assets/<pack>/<name>.svg` as a raw source.
   Completion criterion: file is valid XML; root has `width`, `height`, `viewBox`; fills and strokes use only the five palette hexes from the reference; no `var(` and no theme-only colors.

4. Run `npm run build:assets`.
   Completion criterion: outputs exist in both `generated/brand-videos/<pack>/<name>.svg` and `generated/brand-scenes/<pack>/<name>.svg`, with unchanged root geometry.

5. Run `npm run validate:assets`.
   Completion criterion: validation passes.

6. Report the source path and both generated paths.

## Guardrail

Theme colors belong to `token-motion`. The build applies them. Never bake a brand color into a raw source.
