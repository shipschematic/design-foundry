import { converter, formatHex, inGamut, parse } from "culori";

import paletteData from "../paint-roles.json" with { type: "json" };

export const PALETTE = paletteData.roles;
export const ROLE_NAMES = Object.keys(PALETTE);

const toOklab = converter("oklab");
const toOklch = converter("oklch");
const ROLE_PROTOTYPES = ROLE_NAMES.map((role) => ({
  role,
  hex: PALETTE[role].hex.toUpperCase(),
  lab: toOklab(parse(PALETTE[role].hex)),
}));
const ROLE_BY_HEX = new Map(
  ROLE_PROTOTYPES.map((candidate) => [candidate.hex, candidate.role]),
);

const IGNORED_PAINT =
  /^(?:none|transparent|currentcolor|inherit|unset|initial|context-fill|context-stroke)$/i;

const TOKEN =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]*>|[^<]+/gi;

const PAINT_ATTRIBUTE =
  /(^|\s)(fill|stroke|stop-color|flood-color|lighting-color|color)\s*=\s*(["'])([\s\S]*?)\3/gi;
const STYLE_ATTRIBUTE = /(^|\s)(style)\s*=\s*(["'])([\s\S]*?)\3/gi;
const PAINT_DECLARATION =
  /(^|[;{]|\*\/)(\s*)((?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*:\s*)([^;}{]+)/gi;

function normalizeHex(value) {
  const color = parse(value.trim());
  if (!color) return null;

  if ((color.alpha ?? 1) < 1) {
    throw new Error(
      `Alpha paint is not supported: ${value.trim()}. Flatten transparency in the source SVG, then ingest again.`,
    );
  }

  if (!inGamut("rgb")(color)) {
    throw new Error(
      `Out-of-gamut paint is not supported: ${value.trim()}. Convert it to an sRGB hex, rgb(), or hsl() value.`,
    );
  }

  return formatHex(color).toUpperCase();
}

function paintParts(value) {
  const trimmed = value.trim();
  if (IGNORED_PAINT.test(trimmed)) return null;

  const url = /^url\([^)]*\)\s*/i.exec(trimmed);
  if (!url) return { prefix: "", color: trimmed };

  const fallback = trimmed.slice(url[0].length);
  if (!fallback || IGNORED_PAINT.test(fallback)) return null;
  return { prefix: url[0], color: fallback };
}

function splitImportant(value) {
  const match = /^(.*?)(\s*!\s*important\s*)$/i.exec(value);
  return match
    ? { value: match[1].trimEnd(), suffix: match[2] }
    : { value: value.trimEnd(), suffix: "" };
}

function transformDeclarations(css, transform) {
  return css.replace(
    PAINT_DECLARATION,
    (match, boundary, spacing, property, rawValue) => {
      const { value, suffix } = splitImportant(rawValue);
      if (!paintParts(value)) return match;
      const replaced = transform(value);
      return `${boundary}${spacing}${property}${replaced}${suffix}`;
    },
  );
}

function transformTag(tag, transform) {
  if (!tag.startsWith("<") || /^<\//.test(tag) || /^<\?/.test(tag) || /^<!/.test(tag)) {
    return tag;
  }

  const withPaints = tag.replace(
    PAINT_ATTRIBUTE,
    (match, lead, name, _quote, rawValue) => {
      if (!paintParts(rawValue)) return match;
      return `${lead}${name}="${transform(rawValue)}"`;
    },
  );

  return withPaints.replace(
    STYLE_ATTRIBUTE,
    (match, lead, name, _quote, css) =>
      `${lead}${name}="${transformDeclarations(css, transform)}"`,
  );
}

function transformMarkup(markup, transform) {
  return markup.replace(TOKEN, (token) => {
    if (token.startsWith("<!--") || token.startsWith("<![CDATA[")) return token;
    if (/^<style\b/i.test(token)) {
      return token.replace(
        /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/i,
        (_match, open, css, close) =>
          `${open}${transformDeclarations(css, transform)}${close}`,
      );
    }
    if (token.startsWith("<")) return transformTag(token, transform);
    return token;
  });
}

function paletteHex(value) {
  const hex = normalizeHex(value);
  if (!hex) {
    throw new Error(
      `Unsupported paint value: ${value.trim()}. Use a solid CSS color or flatten it in the source SVG.`,
    );
  }
  return hex;
}

/**
 * Collect every solid paint color that would need a role. URLs, none,
 * currentColor, and other non-paint values are deliberately ignored.
 */
export function collectPaintColors(markup) {
  const colors = new Set();

  transformMarkup(markup, (value) => {
    const parts = paintParts(value);
    if (parts) colors.add(paletteHex(parts.color));
    return value;
  });

  return [...colors];
}

/**
 * Replace every solid paint with a caller-supplied value. Used by the exact
 * build mode to swap canonical colors for brand CSS variables.
 */
export function tokenizePaints(markup, colorMap) {
  const lookup = (hex) =>
    colorMap instanceof Map
      ? (colorMap.get(hex) ?? colorMap.get(hex.toLowerCase()))
      : (colorMap?.[hex] ?? colorMap?.[hex.toLowerCase()]);

  return transformMarkup(markup, (value) => {
    const parts = paintParts(value);
    if (!parts) return value;

    const hex = paletteHex(parts.color);
    const replacement = lookup(hex);
    if (!replacement) {
      throw new Error(`No brand token for ${hex}. Add it to paint-roles.json.`);
    }
    return `${parts.prefix}${replacement}`;
  });
}

/**
 * Map source paint values onto canonical role colors. Throws on a color that
 * the review map does not cover so an unknown palette cannot leak into a
 * generated brand asset.
 */
export function rewritePaints(markup, mapping) {
  const warnings = [];
  const used = new Set();
  const roleOf =
    mapping instanceof Map
      ? (hex) => mapping.get(hex)
      : (hex) => mapping?.[hex];

  const output = transformMarkup(markup, (value) => {
    const parts = paintParts(value);
    if (!parts) return value;

    const hex = paletteHex(parts.color);
    const role = roleOf(hex);
    if (!role) {
      throw new Error(`No role for ${hex}. Add it to the review map.`);
    }
    if (!Object.hasOwn(PALETTE, role)) {
      throw new Error(`Unknown paint role "${role}" for ${hex}.`);
    }
    used.add(role);
    return `${parts.prefix}${PALETTE[role].hex}`;
  });

  if (used.size < 2) {
    warnings.push(
      "Only one paint role was used; review the map before generating brand assets.",
    );
  }

  return { markup: output, warnings };
}

function distance(a, b) {
  return Math.sqrt(
    (a.l - b.l) ** 2 + (a.a - b.a) ** 2 + (a.b - b.b) ** 2,
  );
}

/**
 * Nearest-role suggestion for a foreign SVG. This is intentionally a starting
 * point: the written roles.json is the review surface, not hidden magic.
 */
function nearestRole(lab, roles = ROLE_PROTOTYPES) {
  let nearest = roles[0];
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const candidate of roles) {
    const current = distance(lab, candidate.lab);
    if (current < nearestDistance) {
      nearest = candidate;
      nearestDistance = current;
    }
  }

  return nearest.role;
}

export function inferRoleMap(colors) {
  const unique = [...new Set(colors.map(paletteHex))];
  const mapping = new Map();
  if (unique.length === 0) return mapping;
  if (unique.length === 1) {
    const light = toOklch(parse(unique[0])).l >= 0.8;
    mapping.set(unique[0], light ? "body" : "ink");
    return mapping;
  }

  const entries = unique.map((hex) => {
    const color = parse(hex);
    return { hex, lch: toOklch(color), lab: toOklab(color) };
  });
  const remaining = [...entries];

  const take = (entry, role) => {
    mapping.set(entry.hex, role);
    remaining.splice(remaining.indexOf(entry), 1);
  };

  for (const entry of [...remaining]) {
    const exactRole = ROLE_BY_HEX.get(entry.hex);
    if (exactRole) take(entry, exactRole);
  }
  if (remaining.length === 0) return mapping;

  const body = remaining
    .filter((entry) => entry.lch.l >= 0.8 && entry.lch.c <= 0.12)
    .sort((a, b) => b.lch.l - a.lch.l)[0];
  if (body) take(body, "body");

  const ink = [...remaining].sort((a, b) => a.lch.l - b.lch.l)[0];
  if (ink) take(ink, "ink");

  const bright = remaining.filter((entry) => entry.lch.l >= 0.5);
  const accent = (bright.length > 0 ? bright : remaining).sort(
    (a, b) => b.lch.c - a.lch.c,
  )[0];
  if (accent) take(accent, "accent");

  const shadow = [...remaining].sort((a, b) => a.lch.l - b.lch.l)[0];
  if (shadow) take(shadow, "shadow");

  const midtone = [...remaining].sort((a, b) => b.lch.l - a.lch.l)[0];
  if (midtone) take(midtone, "midtone");

  const assignedRoles = ROLE_PROTOTYPES.filter((candidate) =>
    [...mapping.values()].includes(candidate.role),
  );
  for (const entry of remaining) {
    mapping.set(entry.hex, nearestRole(entry.lab, assignedRoles));
  }

  return mapping;
}

export function markupWarnings(markup) {
  const warnings = [];
  if (/\bcurrentColor\b/i.test(markup)) {
    warnings.push(
      "currentColor is inherited, not mapped. Set explicit paint values in the normalized copy.",
    );
  }
  if (/<(?:mask|filter|image|foreignObject)\b/i.test(markup)) {
    warnings.push(
      "The SVG uses a mask, filter, embedded image, or foreignObject. Check the brand render; only direct paints were remapped.",
    );
  }
  if (
    /\b(?:fill|stroke|stop|flood|lighting)-opacity\s*[:=]|\bopacity\s*[:=]/i.test(
      markup,
    )
  ) {
    warnings.push(
      "The SVG uses opacity attributes. They pass through unchanged; flatten intended transparency before branding.",
    );
  }
  return warnings;
}

export function mappingWarnings(colors, mapping) {
  const warnings = [];
  if (colors.length > ROLE_NAMES.length) {
    warnings.push(
      `${colors.length} colors collapsed onto ${ROLE_NAMES.length} roles. Review every mapping.`,
    );
  }

  const byRole = new Map();
  for (const [hex, role] of mapping) {
    const list = byRole.get(role) ?? [];
    list.push(hex);
    byRole.set(role, list);
  }

  for (const [role, hexes] of byRole) {
    if (hexes.length > 1) {
      warnings.push(`${role}: ${hexes.join(", ")} all share one target color.`);
    }
  }

  if (!byRole.has("body")) {
    warnings.push("No light body role was inferred. Check the lightest source color.");
  }
  if (!byRole.has("ink")) {
    warnings.push("No dark ink role was inferred. Check the darkest source color.");
  }

  return warnings;
}
