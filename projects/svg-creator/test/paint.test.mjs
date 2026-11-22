import test from "node:test";
import assert from "node:assert/strict";

import {
  collectPaintColors,
  inferRoleMap,
  markupWarnings,
  rewritePaints,
  tokenizePaints,
} from "../.layout/asset-kit/scripts/paint.mjs";

test("canonical palette infers exact semantic roles", () => {
  const roles = inferRoleMap([
    "#432818",
    "#6f1d1b",
    "#99582a",
    "#bb9457",
    "#efe3d2",
  ]);

  assert.equal(roles.get("#432818"), "ink");
  assert.equal(roles.get("#6F1D1B"), "shadow");
  assert.equal(roles.get("#99582A"), "midtone");
  assert.equal(roles.get("#BB9457"), "accent");
  assert.equal(roles.get("#EFE3D2"), "body");
});

test("dark and light neutrals map to ink and body", () => {
  const roles = inferRoleMap(["#000000", "#ffffff"]);

  assert.equal(roles.get("#000000"), "ink");
  assert.equal(roles.get("#FFFFFF"), "body");
});

test("paint scanning keeps ignored values out of the palette", () => {
  const markup =
    '<svg><path fill="none"/><path fill="url(#g)"/><path stroke="currentColor"/></svg>';

  assert.deepEqual(collectPaintColors(markup), []);
});

test("rewritePaints replaces attributes, CSS, and gradient stops", () => {
  const markup = [
    '<svg xmlns="http://www.w3.org/2000/svg">',
    '<!-- fill="#FF0000" must stay untouched -->',
    '<defs><linearGradient id="g"><stop stop-color="rgb(255,0,0)"/></linearGradient></defs>',
    '<style>.warm { fill: #ff0000 !important; stroke: #000000; }</style>',
    '<path id="p" fill=\'#ff0000\' stroke="none" style="fill:#ff0000;stroke:#000000"/>',
    '<path fill="url(#g)"/>',
    '</svg>',
  ].join("");

  const mapping = new Map([
    ["#FF0000", "accent"],
    ["#000000", "ink"],
  ]);
  const result = rewritePaints(markup, mapping);

  assert.match(result.markup, /<!-- fill="#FF0000" must stay untouched -->/);
  assert.match(result.markup, /<stop stop-color="#BB9457"\/>/);
  assert.match(result.markup, /fill: #BB9457 !important; stroke: #432818;/);
  assert.match(
    result.markup,
    /<path id="p" fill="#BB9457" stroke="none" style="fill:#BB9457;stroke:#432818"\/>/,
  );
  assert.match(result.markup, /fill="url\(#g\)"/);
  assert.deepEqual(result.warnings, []);
});

test("rewritePaints handles a declaration after a CSS comment", () => {
  const mapping = new Map([["#FF0000", "accent"]]);
  const result = rewritePaints(
    "<svg><style>.a { /* note */ fill: #ff0000; }</style></svg>",
    mapping,
  );

  assert.match(result.markup, /\/\* note \*\/ fill: #BB9457;/);
});

test("rewritePaints maps the fallback after a url paint", () => {
  const mapping = new Map([["#FF0000", "accent"]]);
  const result = rewritePaints(
    '<svg><path fill="url(#g) #ff0000"/></svg>',
    mapping,
  );

  assert.match(result.markup, /fill="url\(#g\) #BB9457"/);
});

test("rewritePaints rejects inherited object keys as roles", () => {
  const mapping = new Map([["#FF0000", "__proto__"]]);

  assert.throws(
    () => rewritePaints('<svg><path fill="#ff0000"/></svg>', mapping),
    /Unknown paint role/,
  );
});

test("out-of-gamut colors are rejected instead of clamped", () => {
  assert.throws(
    () =>
      collectPaintColors(
        '<svg><path fill="color(display-p3 1 0 0)"/></svg>',
      ),
    /Out-of-gamut/,
  );
});

test("a single light color is inferred as body, not ink", () => {
  assert.equal(inferRoleMap(["#ffffff"]).get("#FFFFFF"), "body");
  assert.equal(inferRoleMap(["#111111"]).get("#111111"), "ink");
});

test("tokenizePaints maps normalized rgb colors to brand tokens", () => {
  const map = new Map([["#BB9457", "var(--brand-harvest, #BB9457)"]]);
  const result = tokenizePaints(
    '<svg><path fill="rgb(187 148 87)"/></svg>',
    map,
  );

  assert.match(result, /fill="var\(--brand-harvest, #BB9457\)"/);
});

test("markupWarnings reports opacity that passes through", () => {
  const warnings = markupWarnings(
    '<svg><path fill-opacity=".5" opacity=".8"/></svg>',
  );

  assert.match(warnings.join(" "), /opacity attributes/i);
});

test("rewritePaints refuses colors missing from the mapping", () => {
  const mapping = new Map([["#FF0000", "accent"]]);

  assert.throws(
    () => rewritePaints('<svg><path fill="#000000"/></svg>', mapping),
    /No role for #000000/,
  );
});

test("rewritePaints refuses alpha colors instead of flattening them", () => {
  const mapping = new Map([["#FF0000", "accent"]]);

  assert.throws(
    () => rewritePaints('<svg><path fill="#ff000080"/></svg>', mapping),
    /alpha/i,
  );
});
