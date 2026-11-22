#!/usr/bin/env node
/**
 * Normalize a foreign SVG into the canonical five-color illustration palette.
 *
 * The original is preserved as <name>.source.svg, the normalized copy becomes
 * <name>.svg, and <name>.roles.json records the source-color -> role mapping.
 * Edit that map and rerun --map when the inference needs correction.
 *
 * Usage:
 * npm run ingest -- path/to/file.svg
 * npm run ingest -- path/to/file.svg --name dashboard
 * npm run ingest -- path/to/file.svg --dry-run
 * npm run ingest -- --map assets/imported/dashboard.roles.json
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  PALETTE,
  ROLE_NAMES,
  collectPaintColors,
  inferRoleMap,
  mappingWarnings,
  markupWarnings,
  rewritePaints,
} from "./paint.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const kitDir = path.resolve(scriptDir, "..");
const defaultRoot = path.resolve(kitDir, "../..");

function slugify(value) {
  const slug = value
    .replace(/\.svg$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) throw new Error(`Cannot derive a file name from "${value}".`);
  return slug;
}

function stableMapping(mapping) {
  return Object.fromEntries(
    [...mapping.entries()].sort(([a], [b]) => a.localeCompare(b)),
  );
}

function uniqueWarnings(...groups) {
  return [...new Set(groups.flat())];
}

function importedPaths(rootDir, name) {
  const dir = path.join(rootDir, "assets", "imported");
  return {
    dir,
    sourcePath: path.join(dir, `${name}.source.svg`),
    assetPath: path.join(dir, `${name}.svg`),
    mapPath: path.join(dir, `${name}.roles.json`),
  };
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

/**
 * Infer a role map and write the reviewable ingest artifacts.
 * No file is written until the source has parsed and every paint is mapped.
 */
export async function ingestSvg({
  inputPath,
  rootDir = defaultRoot,
  name,
  force = false,
  dryRun = false,
}) {
  const resolvedInput = path.resolve(inputPath);
  const markup = await fs.readFile(resolvedInput, "utf8");
  const colors = collectPaintColors(markup);

  if (colors.length === 0) {
    throw new Error(
      "No solid paint colors found. The SVG may use only currentColor, URLs, or unsupported color syntax.",
    );
  }

  const slug = slugify(name ?? path.basename(resolvedInput));
  const paths = importedPaths(rootDir, slug);

  if (!dryRun) {
    if (!force) {
      for (const file of [paths.sourcePath, paths.assetPath, paths.mapPath]) {
        if (await exists(file)) {
          throw new Error(
            `${path.relative(rootDir, file)} already exists. Pass --force to replace the generated asset and map.`,
          );
        }
      }
    } else if (await exists(paths.sourcePath)) {
      const preserved = await fs.readFile(paths.sourcePath, "utf8");
      if (preserved !== markup) {
        throw new Error(
          `Refusing to overwrite preserved source ${path.relative(rootDir, paths.sourcePath)}. Use a different --name or keep the original.`,
        );
      }
    }
  }

  const mapping = inferRoleMap(colors);
  const painted = rewritePaints(markup, mapping);
  const warnings = uniqueWarnings(
    mappingWarnings(colors, mapping),
    markupWarnings(markup),
    painted.warnings,
  );
  const assetMarkup = painted.markup;

  const result = {
    name: slug,
    sourcePath: paths.sourcePath,
    assetPath: paths.assetPath,
    mapPath: paths.mapPath,
    mapping,
    colors,
    warnings,
    dryRun,
  };
  if (dryRun) return result;

  await fs.mkdir(paths.dir, { recursive: true });
  await fs.writeFile(paths.sourcePath, markup, "utf8");
  await fs.writeFile(paths.assetPath, assetMarkup, "utf8");
  await fs.writeFile(
    paths.mapPath,
    `${JSON.stringify(
      {
        $comment:
          'Review this map, then set "reviewed": true. Change a role and run: npm run ingest -- --map <this file>',
        name: slug,
        source: path.basename(paths.sourcePath),
        asset: path.basename(paths.assetPath),
        reviewed: false,
        roles: ROLE_NAMES,
        mapping: stableMapping(mapping),
        warnings,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );

  return result;
}

/**
 * Reapply a reviewed roles.json to its preserved source. This is the manual
 * correction path; it does not re-infer anything.
 */
export async function reapplyMapping({
  mapPath,
  rootDir = defaultRoot,
  dryRun = false,
}) {
  const resolvedMap = path.resolve(mapPath);
  const data = JSON.parse(await fs.readFile(resolvedMap, "utf8"));
  if (!data?.source || !data?.asset || !data?.mapping) {
    throw new Error(
      "Role map must contain source, asset, and mapping fields.",
    );
  }
  for (const name of [data.source, data.asset]) {
    if (
      typeof name !== "string" ||
      name.length === 0 ||
      name.includes("/") ||
      name.includes("\\") ||
      name === "." ||
      name === ".."
    ) {
      throw new Error(
        "Role map source and asset must be file names inside the map directory.",
      );
    }
  }
  if (data.asset.toLowerCase().endsWith(".source.svg")) {
    throw new Error(
      "Role map asset must not overwrite a preserved *.source.svg file.",
    );
  }

  const dir = path.dirname(resolvedMap);
  const sourcePath = path.join(dir, data.source);
  const assetPath = path.join(dir, data.asset);
  if (sourcePath === assetPath) {
    throw new Error("Role map source and asset must be different files.");
  }
  const markup = await fs.readFile(sourcePath, "utf8");
  const mapping = new Map(
    Object.entries(data.mapping).map(([hex, role]) => [hex.toUpperCase(), role]),
  );

  for (const [hex, role] of mapping) {
    if (!Object.hasOwn(PALETTE, role)) {
      throw new Error(`Unknown role "${role}" for ${hex} in ${data.name ?? data.asset}.`);
    }
  }

  const painted = rewritePaints(markup, mapping);
  const assetMarkup = painted.markup;
  const warnings = uniqueWarnings(
    mappingWarnings([...mapping.keys()], mapping),
    markupWarnings(markup),
    data.warnings ?? [],
    painted.warnings,
  );
  const result = {
    name: data.name ?? path.basename(assetPath, ".svg"),
    sourcePath,
    assetPath,
    mapPath: resolvedMap,
    mapping,
    warnings,
    dryRun,
  };

  if (!dryRun) {
    await fs.writeFile(assetPath, assetMarkup, "utf8");
    await fs.writeFile(
      resolvedMap,
      `${JSON.stringify(
        {
          ...data,
          name: result.name,
          source: path.basename(sourcePath),
          asset: path.basename(assetPath),
          reviewed: false,
          roles: ROLE_NAMES,
          mapping: stableMapping(mapping),
          warnings,
        },
        null,
        2,
      )}\n`,
      "utf8",
    );
  }
  return result;
}

function usage() {
  return [
    "Normalize a foreign SVG into the canonical illustration palette.",
    "",
    "Usage:",
    "  npm run ingest -- <file.svg> [--name <slug>] [--force] [--dry-run]",
    "  npm run ingest -- --map <roles.json> [--dry-run]",
    "",
    "Outputs:",
    "  assets/imported/<slug>.source.svg   original, never edited",
    "  assets/imported/<slug>.svg          canonical source for the brand build",
    "  assets/imported/<slug>.roles.json   source color -> role review map",
  ].join("\n");
}

function parseArgs(argv) {
  const options = {
    input: null,
    map: null,
    name: null,
    force: false,
    dryRun: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--force") options.force = true;
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--name") options.name = argv[++index] ?? null;
    else if (arg === "--map") options.map = argv[++index] ?? null;
    else if (arg.startsWith("-")) throw new Error(`Unknown option: ${arg}`);
    else if (!options.input) options.input = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }

  return options;
}

function printResult(result) {
  console.log(
    `[ingest] ${result.dryRun ? "dry run: " : ""}${path.basename(result.assetPath)}`,
  );
  for (const [hex, role] of [...result.mapping.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    console.log(`  ${hex} -> ${role.padEnd(8)} ${PALETTE[role].hex}`);
  }
  if (result.warnings.length > 0) {
    for (const warning of result.warnings) console.log(`  warning: ${warning}`);
  }
  if (!result.dryRun) {
    console.log(`  source: ${result.sourcePath}`);
    console.log(`  map:    ${result.mapPath}`);
    console.log("Review the map, then run: npm run build:assets");
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return;
  }
  if (!options.input && !options.map) {
    console.error(usage());
    process.exitCode = 1;
    return;
  }

  const result = options.map
    ? await reapplyMapping({ mapPath: options.map, dryRun: options.dryRun })
    : await ingestSvg({
        inputPath: options.input,
        name: options.name ?? undefined,
        force: options.force,
        dryRun: options.dryRun,
      });

  printResult(result);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`[ingest] ${error.message || error}`);
    process.exitCode = 1;
  });
}
