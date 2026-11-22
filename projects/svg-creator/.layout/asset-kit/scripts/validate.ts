import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fg from "fast-glob";
import { collectPaintColors, markupWarnings } from "./paint.mjs";
import { loadBrands } from "./tokens.ts";
import type { ThemeTokens } from "./types.ts";

const kitDir = fileURLToPath(new URL("..", import.meta.url));
const rootDir = path.resolve(kitDir, "../..");
const errors: string[] = [];
const warnings: string[] = [];

const paletteData = JSON.parse(
  await readFile(new URL("../paint-roles.json", import.meta.url), "utf8"),
) as { roles: Record<string, { hex: string }> };
const knownRawColors = new Set(
  Object.values(paletteData.roles).map((role) => role.hex.toLowerCase()),
);

type RootAttrs = Partial<Record<"width" | "height" | "viewBox", string>>;

function rootAttrs(markup: string): RootAttrs {
  const match = /^<svg\b([^>]*)>/.exec(markup.trimStart());
  if (!match) return {};

  const attrs: RootAttrs = {};
  for (const name of ["width", "height", "viewBox"] as const) {
    const found = new RegExp(`\\b${name}="([^"]+)"`).exec(match[1] ?? "");
    if (found?.[1]) attrs[name] = found[1];
  }
  return attrs;
}

function validateBrands(brands: ThemeTokens[]): void {
  for (const brand of brands) {
    for (const slot of ["accent", "border", "cta", "surface", "text"]) {
      if (!brand.color[slot]) {
        errors.push(`${brand.id}: missing semantic color slot ${slot}`);
      }
    }
  }
}

async function validateSources(): Promise<Map<string, RootAttrs>> {
  const files = await fg("assets/**/*.svg", {
    cwd: rootDir,
    absolute: true,
    ignore: ["**/*.source.svg"],
  });
  const expected = new Map<string, RootAttrs>();

  for (const file of files) {
    const markup = await readFile(file, "utf8");
    const relativePath = path.relative(rootDir, file);
    expected.set(
      relativePath.split(/[/\\]/).slice(1).join("/"),
      rootAttrs(markup),
    );

    if (relativePath.split(/[/\\]/).includes("imported")) {
      for (const warning of markupWarnings(markup)) {
        warnings.push(`${relativePath}: ${warning}`);
      }
    }

    let colors: string[] = [];
    if (/var\(--brand-/.test(markup)) {
      errors.push(`${relativePath}: canonical source was tokenized in place`);
    } else {
      try {
        colors = collectPaintColors(markup).map((color) =>
          color.toLowerCase(),
        );
      } catch (error) {
        errors.push(
          `${relativePath}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (colors.length === 0) {
      errors.push(`${relativePath}: no raw palette colors`);
    }

    for (const color of colors) {
      if (!knownRawColors.has(color)) {
        errors.push(`${relativePath}: unknown raw color ${color}`);
      }
    }

    if (relativePath.split(/[/\\]/).includes("imported")) {
      const mapPath = file.replace(/\.svg$/i, ".roles.json");
      try {
        const map = JSON.parse(await readFile(mapPath, "utf8")) as {
          reviewed?: boolean;
        };
        if (map.reviewed !== true) {
          errors.push(
            `${relativePath}: imported role map is not reviewed; set "reviewed": true after inspecting the generated preview`,
          );
        }
      } catch {
        errors.push(`${relativePath}: imported SVG is missing its role map`);
      }
    }
  }

  console.log(`[validate] ${files.length} source SVG${files.length === 1 ? "" : "s"} checked.`);
  return expected;
}

async function validateGenerated(
  brands: ThemeTokens[],
  expected: Map<string, RootAttrs>,
): Promise<void> {
  const validBrands = new Set(brands.map((brand) => brand.id));
  const files = await fg("generated/**/*.svg", {
    cwd: rootDir,
    absolute: true,
  });

  for (const file of files) {
    const markup = await readFile(file, "utf8");
    const relativePath = path.relative(rootDir, file);
    const parts = relativePath.split(/[/\\]/);
    const brandFolder = parts[1];
    const sourcePath = parts.slice(2).join("/");

    if (!validBrands.has(brandFolder)) {
      errors.push(`${relativePath}: unknown brand folder`);
    }

    if (/var\(--|color\(\s*srgb|=&quot;/.test(markup)) {
      errors.push(`${relativePath}: unresolved var, color, or leaked attribute`);
    }

    const actual = rootAttrs(markup);
    const wanted = expected.get(sourcePath);
    if (wanted) {
      for (const name of ["width", "height", "viewBox"] as const) {
        if (wanted[name] && actual[name] !== wanted[name]) {
          errors.push(
            `${relativePath}: ${name} changed (${wanted[name]} -> ${actual[name] ?? "missing"})`,
          );
        }
      }
    }

    const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    if (duplicates.length > 0) {
      errors.push(
        `${relativePath}: duplicate id ${[...new Set(duplicates)].join(", ")}`,
      );
    }
  }

  console.log(`[validate] ${files.length} generated SVG${files.length === 1 ? "" : "s"} checked.`);
}

const brands = await loadBrands(kitDir);
validateBrands(brands);
const expected = await validateSources();
await validateGenerated(brands, expected);

if (warnings.length > 0) {
  for (const warning of warnings) console.warn(`[validate] warning: ${warning}`);
}

if (errors.length > 0) {
  for (const error of errors) console.error(`[validate] ${error}`);
  process.exitCode = 1;
} else {
  console.log("[validate] Sources untouched, geometry preserved, brands pass.");
}
