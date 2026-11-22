# Brand Scenes — Design System

> Monochrome cinematic, derived from `archived/context-window`. High contrast on
> a pure black stage, with rainbow segment accents for data.

## Source

`archived/context-window/src/style.css` plus its segment palette in `src/main.ts`.
The original `.layout/brand-videos` kit repeated the scenes espresso/gold palette,
so it is not used as the color source.

## Quick Reference

**Aesthetic:** Pure black stage, near-black panels, white/gray type, system UI.
Color appears only in data segments and the reject mark.

### Color Palette

| Role            | Token                                | Value     |
| --------------- | ------------------------------------ | --------- |
| Background      | `--surface`                          | `#000000` |
| Panels          | `--surface-top` / `--surface-bottom` | `#111111` |
| Bar track       | `--track` / `--deep`                 | `#0A0A0A` |
| Primary text    | `--text`                             | `#FFFFFF` |
| Muted text      | `--text-muted`                       | `#AAAAAA` |
| Subtle text     | `--text-muted` (soft)                | `#666666` |
| Border          | `--border`                           | `#222222` |
| Accent / strong | `--accent`                           | `#22D3EE` |
| CTA / reject    | `--cta` / `--danger`                 | `#E11D48` |
| CTA hover       | `--cta-hover`                        | `#FB7185` |
| Segment 1       | `--segment-1`                        | `#60A5FA` |
| Segment 2       | `--segment-2`                        | `#C084FC` |
| Segment 3       | `--segment-3`                        | `#FBBF24` |
| Segment 4       | `--segment-4`                        | `#F87171` |
| Segment 5       | `--segment-5`                        | `#4ADE80` |

### Typography

- **UI + headlines:** system sans (`-apple-system`, `Segoe UI`, `Roboto`).
- **Metadata:** `JetBrains Mono`.
- **Weights:** 400–600. No serif display face.

### Motion

Follow the semantic reveal pattern: opacity plus a small Y shift, never layout
animation. The reference timeline fills segments in order, then fades the stage
and reveals the reject mark.

### Rules

1. Do not tint surfaces. Panels stay neutral gray.
2. Use color for one job: labeling data segments.
3. Keep CTA red for rejects and destructive emphasis only.
4. Body copy is `#FFFFFF`; secondary copy is `#AAAAAA` or `#666666`.
