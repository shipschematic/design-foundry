# Icon packs

Stroke icon geometry recovered from the retired `svg-creator` repo. Unlike the
packs under `assets/robot`, `assets/props`, and `assets/concept-diagrams`, these
are not part of the `npm run build:assets` brand pipeline. They render from JSON
geometry with a Python generator.

## Packs

| Pack             | Config                | Icons |
| ---------------- | --------------------- | ----- |
| FeatherMotion    | `configs/svg_icons.json`      | 58 |
| FeatherMotion-AI | `configs/svg_icons_ai.json`   | 55 |
| FeatherMotion-SaaS | `configs/svg_icons_saas.json` | 22 |

24×24 viewBox, 2px round stroke. Geometry is Lucide-derived and baked into JSON.

## Usage

```bash
python3 assets/icons/svg_generator.py --pack FeatherMotion-SaaS --variant dark
python3 assets/icons/svg_generator.py --pack FeatherMotion --variant light -o /tmp/icons
```

Output defaults to `assets/icons/generated/<pack>/<variant>/`. Ink colour comes
from `configs/theme.json`, so one geometry source renders both variants.

## Caveats

- Stroke colour in the JSON is `#ffffff`; pass the variant ink via `--variant`
  rather than editing the configs.
- `configs/theme.py` and `configs/theme.json` travel with the generator because
  the variant lookup lives there. Paths were adjusted from the original
  `tools/configs/` layout.
- The one-off rebuild scripts from the old repo (`_build_saas.py`,
  `_rebuild_fm.py`) were not copied: they are hardcoded to the `/lottie` project.
