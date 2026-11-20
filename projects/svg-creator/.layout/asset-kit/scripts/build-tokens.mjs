/**
 * Compiles the brand kits in tokens/brands into:
 *   - src/styles/themes.generated.css  (one [data-brand] custom property block per kit)
 *   - theme/brands.generated.ts        (brand ids + metadata for the runtime switch)
 *
 * Map files (tokens/brands/<id>/map.json) translate kit-specific token names into the
 * semantic contract in tokens/semantic.json. Aliases use DTCG reference syntax.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tokensDir = path.join(root, "tokens");
const brandsDir = path.join(tokensDir, "brands");
const cssOut = path.join(root, "styles", "themes.generated.css");
const tsOut = path.join(root, "theme", "brands.generated.ts");

const readJson = async (file) => JSON.parse(await fs.readFile(file, "utf8"));

const getNode = (tree, dotted) =>
  dotted
    .split(".")
    .reduce((node, key) => (node == null ? node : node[key]), tree);

/** Resolve `{a.b.c}` references against a kit token tree. */
const resolveAliases = (value, tree) => {
  if (typeof value !== "string") return value;
  const whole = value.match(/^\{([^}]+)\}$/);
  if (whole) {
    const node = getNode(tree, whole[1]);
    if (!node || node.$value === undefined) {
      throw new Error(`Unresolved token reference: ${value}`);
    }
    return Array.isArray(node.$value) ? node.$value : node.$value;
  }
  return value.replace(/\{([^}]+)\}/g, (_, ref) => {
    const node = getNode(tree, ref);
    if (!node || node.$value === undefined) {
      throw new Error(`Unresolved token reference: {${ref}}`);
    }
    const v = node.$value;
    return Array.isArray(v)
      ? v.map((part) => `'${part}'`).join(", ")
      : String(v);
  });
};

const mapTree = (node, tree) => {
  if (node && typeof node === "object" && !Array.isArray(node)) {
    const out = {};
    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith("$")) continue;
      out[key] = mapTree(value, tree);
    }
    return out;
  }
  return resolveAliases(node, tree);
};

const kebab = (name) =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const formatValue = (value) =>
  Array.isArray(value)
    ? value.map((part) => `"${part}"`).join(", ")
    : String(value);

const main = async () => {
  const semantic = await readJson(path.join(tokensDir, "semantic.json"));
  const entries = (await fs.readdir(brandsDir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  const defaultIds = [];
  for (const id of entries) {
    const kit = await readJson(path.join(brandsDir, id, "kit.json"));
    if (kit.default === true) defaultIds.push(id);
  }
  const defaultId = defaultIds[0];
  entries.sort((a, b) =>
    a === defaultId ? -1 : b === defaultId ? 1 : a.localeCompare(b),
  );

  if (entries.length === 0)
    throw new Error("No brand kits found in tokens/brands");

  const blocks = [];
  const brands = [];

  for (const id of entries) {
    const dir = path.join(brandsDir, id);
    const kit = await readJson(path.join(dir, "kit.json"));
    const tokens = await readJson(path.join(dir, "tokens.json"));
    const map = await readJson(path.join(dir, "map.json"));
    const resolved = mapTree(map, tokens);

    const tree = {};
    for (const slot of Object.keys(semantic.color ?? {})) {
      if (resolved.color?.[slot] === undefined) {
        throw new Error(`${id}: missing required color slot "${slot}"`);
      }
      tree[slot] = { $value: resolved.color[slot], $type: "color" };
    }
    tree.font = {};
    for (const slot of Object.keys(semantic.font ?? {})) {
      tree.font[slot] = {
        $value: resolved.font?.[slot] ?? "",
        $type: "fontFamily",
      };
    }
    tree.opacity = {};
    for (const slot of Object.keys(semantic.opacity ?? {})) {
      tree.opacity[slot] = {
        $value: resolved.opacity?.[slot] ?? 1,
        $type: "number",
      };
    }

    const selector =
      id === entries[0]
        ? `:root,\n[data-brand="${id}"]`
        : `[data-brand="${id}"]`;
    const body = Object.entries(tree)
      .flatMap(([group, values]) =>
        group === "font" || group === "opacity"
          ? Object.entries(values).map(([name, token]) => [
              `${group}-${name}`,
              token.$value,
            ])
          : [[group, values.$value]],
      )
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, value]) => `  --${kebab(name)}: ${formatValue(value)};`)
      .join("\n");
    blocks.push(`/* ${id} */\n${selector} {\n${body}\n}`);

    brands.push({
      id,
      name: kit.name ?? id,
      version: kit.version ?? "0.0.0",
      description: kit.description ?? "",
    });
    console.log(
      `${id}: ${Object.keys(semantic.color).length} color slots, ${Object.keys(semantic.font).length} fonts, ${Object.keys(semantic.opacity).length} opacity`,
    );
  }

  const header = `/*\n * Generated by scripts/build-tokens.mjs. Do not edit.\n * Source: tokens/brands/<id>/{tokens.json,map.json}\n * Contract: tokens/semantic.json\n */\n\n`;
  await fs.writeFile(cssOut, header + blocks.join("\n") + "\n");

  const ids = brands.map((brand) => JSON.stringify(brand.id)).join(" | ");
  const ts = `/* Generated by scripts/build-tokens.mjs. Do not edit. */

export type BrandId = ${ids};

export const DEFAULT_BRAND: BrandId = ${JSON.stringify(brands[0].id)};

export const BRANDS = ${JSON.stringify(brands, null, 2)} as const satisfies readonly {
  id: BrandId;
  name: string;
  version: string;
  description: string;
}[];

export const BRAND_IDS = BRANDS.map((brand) => brand.id);

export const isBrandId = (value: string | null | undefined): value is BrandId =>
  BRAND_IDS.some((id) => id === value);
`;
  await fs.mkdir(path.dirname(tsOut), { recursive: true });
  await fs.writeFile(tsOut, ts);

  console.log(`wrote ${path.relative(root, cssOut)}`);
  console.log(`wrote ${path.relative(root, tsOut)}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
