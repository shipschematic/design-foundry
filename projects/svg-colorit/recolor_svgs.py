"""Batch-recolor the SVGs in Assets/ into Outputs/ using palette.json.

The rewrite walks the document as tokens — comment, CDATA, <style> block, tag, text — and
edits only paint: the fill/stroke/stop-color attributes and the colour declarations inside a
style attribute. That is deliberate. A blind regex over `<[^>]+>` treats a `<!-- … -->`
comment as one giant tag, which is fine for generated icons and ruinous for an authored
file: its rig documentation lives in a comment and mentions group ids like #feet, which read
as hex colours. url(#…) paint references are left alone for the same reason — the paint
server's own stops get recolored when the scan reaches them.
"""
import json, os, re

CFG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "palette.json")
with open(CFG_PATH, "r", encoding="utf-8") as _f:
    CFG = json.load(_f)

ELECTRIC_CORAL = CFG["palette"]["primary"]
SAND_MIST = CFG["palette"]["detail_fill"]
SLATE_ECHO = CFG["palette"]["stroke"]

_ORANGE = CFG["detection"]["orange"]
_DETAIL_DELTA = CFG["detection"]["detail"]["min_saturation_delta"]
STROKE_PROPS = CFG["stroke_props"]

HEX = re.compile(r"#[0-9a-fA-F]{3,8}")
PAINT_ATTRS = {"fill", "stroke", "stop-color", "flood-color", "lighting-color"}
# Comments and CDATA must precede the generic tag pattern, or "<!--" is read as a tag.
TOKEN = re.compile(
    r"<!--.*?-->|<!\[CDATA\[.*?\]\]>|<style\b[^>]*>.*?</style>|<[^>]*>|[^<]+",
    re.DOTALL,
)
ATTR = re.compile(r"([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*([\"'])(.*?)\2", re.DOTALL)


def _rgb(hex_code):
    code = hex_code.lstrip("#")
    if len(code) == 3:
        code = "".join(c * 2 for c in code)
    if len(code) not in (6, 8):
        return None
    try:
        return int(code[0:2], 16), int(code[2:4], 16), int(code[4:6], 16)
    except ValueError:
        return None


def is_orange(hex_code):
    rgb = _rgb(hex_code)
    if rgb is None:
        return False
    r, g, b = rgb
    return r > _ORANGE["min_r"] and g > _ORANGE["min_g"] and b < _ORANGE["max_b"]


def is_detail_color(hex_code):
    rgb = _rgb(hex_code)
    if rgb is None:
        return False
    return max(rgb) - min(rgb) > _DETAIL_DELTA


def recolor_paint(attribute, value):
    """Map one paint value onto the palette. References and non-colours pass through."""
    name = attribute.rsplit(":", 1)[-1].lower()
    if name not in PAINT_ATTRS:
        return value
    stripped = value.strip()
    if stripped.startswith("url(") or stripped in ("none", "transparent", "inherit", "currentColor"):
        return value
    hexes = HEX.findall(stripped)
    if not hexes:
        return value
    if any(is_orange(h) for h in hexes):
        return ELECTRIC_CORAL
    if name == "fill":
        return SAND_MIST if is_detail_color(hexes[0]) else "none"
    return SLATE_ECHO


def recolor_style(value):
    def declaration(decl):
        prop, sep, val = decl.partition(":")
        if not sep:
            return decl
        painted = recolor_paint(prop.strip(), val)
        return decl if painted == val.strip() else f"{prop}:{painted}"

    return ";".join(declaration(d) for d in value.split(";"))


def recolor_tag(tag):
    def substitute(match):
        attribute, quote, value = match.groups()
        name = attribute.lower()
        if name in PAINT_ATTRS:
            return f"{attribute}={quote}{recolor_paint(name, value)}{quote}"
        if name == "style":
            return f"{attribute}={quote}{recolor_style(value)}{quote}"
        return match.group(0)

    return ATTR.sub(substitute, tag)


def recolor_css(css_inner):
    def rule(match):
        selector, props = match.group(1).strip(), match.group(2)
        hexes = HEX.findall(props)
        if any(is_orange(h) for h in hexes):
            body = f"fill: {ELECTRIC_CORAL}; stroke: {ELECTRIC_CORAL}; {STROKE_PROPS}"
        elif hexes and is_detail_color(hexes[0]):
            body = f"fill: {SAND_MIST}; stroke: {SLATE_ECHO}; {STROKE_PROPS}"
        else:
            body = f"fill: none; stroke: {SLATE_ECHO}; {STROKE_PROPS}"
        return f"{selector} {{{body}}}"

    return re.sub(r"([^{}]+?)\s*\{([^}]*)\}", rule, css_inner, flags=re.DOTALL)


def process_svg(input_path, output_path):
    with open(input_path, "r", encoding="utf-8") as f:
        content = f.read()

    def rewrite(token):
        text = token.group(0)
        if text.startswith("<!--") or text.startswith("<![CDATA[") or text.startswith("</"):
            return text
        if text.startswith("<style"):
            inner = re.search(r"<style[^>]*>(.*)</style>", text, re.DOTALL)
            if not inner:
                return text
            opening = text[:text.find(">") + 1]
            return f"{opening}\n{recolor_css(inner.group(1))}\n</style>"
        if text.startswith("<svg"):
            return text
        return recolor_tag(text)

    out = TOKEN.sub(rewrite, content)

    with open(output_path, "w", encoding="utf-8") as f:
        f.write(out)
    print(f"  Processed: {os.path.basename(input_path)}")


script_dir = os.path.dirname(os.path.abspath(__file__))
input_root = os.path.join(script_dir, CFG["io"]["input_dir"])
output_root = os.path.join(script_dir, CFG["io"]["output_dir"])

count = 0
for dirpath, dirnames, filenames in os.walk(input_root):
    rel_path = os.path.relpath(dirpath, input_root)
    out_dir = output_root if rel_path == "." else os.path.join(output_root, rel_path)
    svgs = [f for f in filenames if f.lower().endswith(".svg")]
    if not svgs:
        continue
    os.makedirs(out_dir, exist_ok=True)
    for svg in svgs:
        process_svg(os.path.join(dirpath, svg), os.path.join(out_dir, svg))
        count += 1

print(f"Done — processed {count} SVG(s).")
