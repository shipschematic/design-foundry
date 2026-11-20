import json
import os
import sys
from xml.etree import ElementTree as ET

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from configs.theme import variant_theme

CONFIGS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "configs"))
BASE_CONFIG = os.path.join(CONFIGS_DIR, "svg_icons.json")

# The one place that maps a pack name to its geometry config. create_loader.py
# reads baked SVGs from Assets/ and never loads these two files, so without this
# mapping svg_icons_ai.json and svg_icons_saas.json are unrecoverable sources.
PACK_CONFIGS = {
    "FeatherMotion": "svg_icons.json",
    "FeatherMotion-AI": "svg_icons_ai.json",
    "FeatherMotion-SaaS": "svg_icons_saas.json",
}
DEFAULT_PACK = "FeatherMotion"


def config_path_for_pack(pack):
    try:
        return os.path.join(CONFIGS_DIR, PACK_CONFIGS[pack])
    except KeyError:
        raise ValueError(
            f"Unknown pack: {pack}. Available: {sorted(PACK_CONFIGS)}"
        ) from None


def _load_icons(config_path=None):
    path = config_path or BASE_CONFIG
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def generate_svg(icon_name, config_path=None, stroke_color=None, viewbox=None):
    icons = _load_icons(config_path)
    tmpl = icons.get(icon_name)
    if not tmpl:
        raise ValueError(f"Unknown icon: {icon_name}. Available: {list(icons.keys())}")

    svg = ET.Element("svg")
    svg.set("xmlns", "http://www.w3.org/2000/svg")
    svg.set("width", str(tmpl["width"]))
    svg.set("height", str(tmpl["height"]))
    if viewbox:
        svg.set("viewBox", f"{viewbox[0]} {viewbox[1]} {viewbox[2]} {viewbox[3]}")
    else:
        svg.set("viewBox", f"0 0 {tmpl['width']} {tmpl['height']}")

    for part in tmpl["parts"]:
        g = ET.SubElement(svg, "g")
        if part.get("name"):
            g.set("id", part["name"])
        path = ET.SubElement(g, "path")
        path.set("d", part["d"])
        path.set("fill", part.get("fill", "none"))
        stroke = stroke_color or part.get("stroke")
        if not stroke:
            raise ValueError(
                f"No stroke colour for {icon_name}/{part.get('name')}: pass an explicit"
                " stroke_color (from configs/theme.json) or set 'stroke' on the part"
            )
        path.set("stroke", stroke)
        path.set("stroke-width", str(part.get("stroke_width", 2)))
        path.set("stroke-linecap", part.get("stroke_linecap", "round"))
        path.set("stroke-linejoin", part.get("stroke_linejoin", "round"))

    ET.indent(svg)
    return ET.tostring(svg, encoding="unicode", xml_declaration=True)


def generate_all_svgs(output_dir, config_path=None, stroke_color=None):
    os.makedirs(output_dir, exist_ok=True)
    icons = _load_icons(config_path)
    for name in icons:
        svg_str = generate_svg(name, config_path, stroke_color)
        path = os.path.join(output_dir, f"{name}.svg")
        with open(path, "w", encoding="utf-8") as f:
            f.write(svg_str)
        print(f"  Created: {path}")


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="Generate SVG assets from the geometry config + theme.json colours"
    )
    parser.add_argument("--pack", default=DEFAULT_PACK, choices=sorted(PACK_CONFIGS))
    parser.add_argument("--variant", default="dark")
    parser.add_argument("-o", "--output", help="default: assets/<pack>/<variant>")
    args = parser.parse_args()

    # Ink comes from configs/theme.json, so both variants derive from one geometry
    # source instead of duplicating every icon per variant.
    ink = variant_theme(args.variant, args.pack)["ink"]
    out = args.output or os.path.join(
        os.path.dirname(os.path.abspath(__file__)), "generated", args.pack, args.variant
    )

    print(f"{args.pack}/{args.variant}: ink={ink} -> {out}")
    generate_all_svgs(out, config_path=config_path_for_pack(args.pack), stroke_color=ink)
