# SVG Colorit 🎨

A single Python script that batch-processes SVG files — replaces colors with a custom palette while preserving stroke/detail logic.

## Usage

1. Place `.svg` files in the **`Assets/`** folder.
2. Run the script:

```bash
uv run python recolor_svgs.py
```

3. Processed SVGs are output to **`Outputs/`** with the same folder structure.

### Batch file

On Windows, double-click `recolor_svgs.bat` instead.

## Color Palette

The palette, the classification thresholds, and the stroke styling all live in
[`palette.json`](palette.json) — edit that file, not the script. The table below is
descriptive only; `palette.json` is the source of truth.

| Token | Role |
|-------|------|
| Electric Coral | `palette.primary` — the retint target |
| Sand Mist | `palette.detail_fill` |
| Slate Echo | `palette.stroke` |

## How it works

- Orange-ish colors → replaced with **Electric Coral**
- Detail colors (high saturation) → filled with **Sand Mist**, stroked with **Slate Echo**
- Everything else → fill set to `none`, stroke set to **Slate Echo**

Only paint is touched: the `fill` / `stroke` / `stop-color` attributes and the colour
declarations inside a `style` attribute. Comments, element `id`s and `url(#…)` references
pass through untouched, so an authored file keeps its documentation and its pattern fills —
the paint server's own stops are recolored when the scan reaches them.

## Changing the colours

Edit `palette.json` → `palette.primary` / `detail_fill` / `stroke` and re-run. Nothing in
`recolor_svgs.py` names a colour, so a re-tint is a data change: swapping the trio to
`#20B4A6 / #E8F1EA / #1B3A4B` produced a second rendering of the same file whose only
difference, verified with `sed 's/#[0-9a-fA-F]\{6\}/#HEX/g' | cmp`, was the hex literals.

## The rig asset

`Assets/asset.svg` is the hand-drawn robot mascot the other two tools use — 19 KB, 25 comment
blocks, four `<defs>` hatch patterns, 20 groups carrying `transform-origin` pivots. It exists
because generated icons do not exercise the parts of this script that matter for authored files.

Run over it, the script reports 48 recolored tokens and changes **nothing else**: same token
count, comments byte-identical, all 38 `id`s, all 20 pivots and all 5 `url(#…)` references
intact — which is what lets `svg-animator` animate the recolored copy with exactly the same
motion tree as the original.

One threshold had to move for that to be true. The robot's ivory body fills are `#EFE3D2`,
whose saturation delta is 25; under the original `detection.detail.min_saturation_delta: 30`
they fell to the "everything else → `fill: none`" rule and the recolored robot came back with a
hollow head, a hollow torso and no REC dot. The threshold is now `20`. The flat icon packs cannot
be affected by it: every one of the 818 `fill` attributes across their 270 SVGs is already
`fill="none"`, so no corpus colour ever reaches that test.

## License

MIT
