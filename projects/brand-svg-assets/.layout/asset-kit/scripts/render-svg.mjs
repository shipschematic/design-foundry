/**
 * Renders each source SVG once per brand using token-motion's CSS variables.
 * Sources stay raw. Colors swap to var(--brand-*) in memory only, Chrome
 * resolves them against themes.generated.css + global.css, then the original
 * SVG DOM is serialized. No geometry or viewBox rewrite.
 */
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fg from "fast-glob";
import { optimize } from "svgo";

import paletteData from "../paint-roles.json" with { type: "json" };
import { tokenizePaints } from "./paint.mjs";

const kitDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rootDir = path.resolve(kitDir, "../..");
const assetsDir = path.join(rootDir, "assets");
const outRoot = path.join(rootDir, "generated");
const cssPath = path.join(kitDir, "styles", "themes.generated.css");
const globalCssPath = path.join(kitDir, "styles", "global.css");

const args = process.argv.slice(2);
const brandIndex = args.indexOf("--brand");
const onlyBrand = brandIndex === -1 ? null : args[brandIndex + 1];

const COLOR_MAP = new Map(
  Object.values(paletteData.roles).map((role) => [
    role.hex.toLowerCase(),
    `var(${role.cssVar}, ${role.hex})`,
  ]),
);

const ROLE_VARS = Object.fromEntries(
  Object.entries(paletteData.roles).map(([id, role]) => [id, role.cssVar]),
);

function titleCase(value) {
  return value
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

async function readBrandPalette(page) {
  const values = await page.evaluate((vars) => {
    const style = getComputedStyle(document.documentElement);
    const read = (name) => style.getPropertyValue(name).trim();
    return {
      accent: read("--accent"),
      background: read("--surface"),
      light: read("--text"),
      dark: read("--deep"),
      roles: Object.fromEntries(
        Object.entries(vars).map(([id, name]) => [id, read(name)]),
      ),
    };
  }, ROLE_VARS);

  const roles = {};
  for (const [id, meta] of Object.entries(paletteData.roles)) {
    roles[id] = {
      label: titleCase(id),
      description: meta.description ?? "",
      hex: values.roles[id] || meta.hex,
    };
  }

  return {
    accent: values.accent || roles.accent?.hex || "",
    background: values.background || roles.ink?.hex || "",
    light: values.light || roles.body?.hex || "",
    dark: values.dark || roles.ink?.hex || "",
    roles,
  };
}

function categoriesFor(sources) {
  const categories = [];
  const seen = new Set();
  for (const source of sources) {
    if (!source.category || seen.has(source.category)) continue;
    seen.add(source.category);
    categories.push({
      id: source.category,
      label: titleCase(source.category),
    });
  }
  return categories;
}

async function waitForReady() {
  if (existsSync(cssPath) && existsSync(globalCssPath)) return;
  throw new Error(
    "styles/themes.generated.css or styles/global.css missing. Run npm run tokens first.",
  );
}

function findChrome() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }
  const cache = path.join(process.env.HOME || "", ".cache", "puppeteer");
  const candidates = [];
  const walk = async (dir) => {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name === "chrome-headless-shell" || entry.name === "chrome") {
        candidates.push(full);
      }
    }
  };
  return walk(cache).then(() => candidates[0]);
}

async function brands() {
  const brandsDir = path.join(kitDir, "tokens", "brands");
  const entries = await fs.readdir(brandsDir, { withFileTypes: true });
  const ids = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  const kits = await Promise.all(
    ids.map(async (id) => ({
      id,
      kit: JSON.parse(
        await fs.readFile(path.join(brandsDir, id, "kit.json"), "utf8"),
      ),
    })),
  );

  return kits
    .filter(({ id }) => !onlyBrand || id === onlyBrand)
    .sort((a, b) => Number(b.kit.default === true) - Number(a.kit.default === true))
    .map(({ id, kit }) => ({
      id,
      name: kit.displayName ?? kit.name ?? id,
      version: kit.version ?? "",
    }));
}

async function resolveCssVariables(page) {
  await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const pattern = /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/g;

    const resolveValue = (value, depth = 0) => {
      if (depth > 5) return value;
      return value.replace(pattern, (_match, name, fallback) => {
        const direct = rootStyle.getPropertyValue(name).trim();
        const base = direct || (fallback == null ? "" : fallback.trim());
        if (!base) return _match;
        return base.includes("var(") ? resolveValue(base, depth + 1) : base;
      });
    };

    for (const element of document.querySelectorAll("*")) {
      for (const attribute of [...element.attributes]) {
        if (!attribute.value.includes("var(--")) continue;
        element.setAttribute(attribute.name, resolveValue(attribute.value));
      }
    }

    for (const style of document.querySelectorAll("svg style")) {
      style.textContent = resolveValue(style.textContent);
    }
  });
}

async function extractSvg(page, assetPath) {
  return page.evaluate((selector) => {
    const element = document.querySelector(
      `svg[data-asset="${CSS.escape(selector)}"]`,
    );
    if (!element) throw new Error(`Missing SVG for ${selector}`);

    const clone = element.cloneNode(true);
    clone.removeAttribute("data-asset");
    return new XMLSerializer().serializeToString(clone);
  }, assetPath);
}

async function unreviewedImports(sources) {
  const pending = [];
  for (const source of sources) {
    if (!source.relativePath.startsWith("imported/")) continue;
    const mapPath = path.join(
      assetsDir,
      source.relativePath.replace(/\.svg$/i, ".roles.json"),
    );
    if (!existsSync(mapPath)) {
      pending.push(`${source.relativePath} (missing role map)`);
      continue;
    }
    const map = JSON.parse(await fs.readFile(mapPath, "utf8"));
    if (map.reviewed !== true) pending.push(source.relativePath);
  }
  return pending;
}

async function main() {
  await waitForReady();

  const selectedBrands = await brands();
  if (selectedBrands.length === 0) throw new Error("No brands selected.");

  const sourceFiles = (
    await fg("assets/**/*.svg", {
      cwd: rootDir,
      absolute: true,
      ignore: ["**/*.source.svg"],
    })
  ).sort((a, b) => a.localeCompare(b));
  if (sourceFiles.length === 0) throw new Error("No source SVGs found.");

  const sources = await Promise.all(
    sourceFiles.map(async (file) => {
      const relativePath = path.relative(assetsDir, file).split(path.sep).join("/");
      return {
        relativePath,
        category: relativePath.split("/")[0],
        markup: await fs.readFile(file, "utf8"),
      };
    }),
  );

  const pendingReview = await unreviewedImports(sources);
  if (pendingReview.length > 0) {
    console.log(
      `[render] ${pendingReview.length} imported SVG(s) still need review: ${pendingReview.join(", ")}`,
    );
  }

  const themesCss = await fs.readFile(cssPath, "utf8");
  const globalCss = (await fs.readFile(globalCssPath, "utf8")).replace(
    /^@import\s+["']\.\/themes\.generated\.css["'];?\s*$/m,
    "",
  );
  const css = `${themesCss}\n${globalCss}`;

  const browser = await puppeteerLaunch();
  const manifest = {
    generatedAt: new Date().toISOString(),
    categories: categoriesFor(sources),
    brands: selectedBrands,
    items: [],
  };

  await fs.rm(outRoot, { recursive: true, force: true });
  await fs.mkdir(outRoot, { recursive: true });

  try {
    for (const brand of selectedBrands) {
      const html = `<!doctype html><html data-brand="${brand.id}"><head><meta charset="utf-8"><style>${css}</style></head><body style="margin:0">${sources
        .map((source) =>
          tokenizePaints(source.markup, COLOR_MAP).replace(
            /<svg\b/,
            `<svg data-asset="${source.relativePath}"`,
          ),
        )
        .join("\n")}</body></html>`;

      const page = await browser.newPage();
      try {
        await page.setContent(html, { waitUntil: "load" });
        await resolveCssVariables(page);
        Object.assign(brand, await readBrandPalette(page));

        for (const source of sources) {
          const markup = await extractSvg(page, source.relativePath);
          const optimized = optimize(markup, { multipass: true }).data;
          const outputPath = path.join(outRoot, brand.id, source.relativePath);

          await fs.mkdir(path.dirname(outputPath), { recursive: true });
          await fs.writeFile(outputPath, `${optimized}\n`, "utf8");

          manifest.items.push({
            id: path.basename(source.relativePath, ".svg"),
            brand: brand.id,
            category: source.category,
            source: `assets/${source.relativePath}`,
            files: {
              svg: `/generated/${brand.id}/${source.relativePath}`,
            },
          });
        }
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }

  await fs.writeFile(
    path.join(outRoot, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );

  console.log(
    `[render] ${manifest.items.length} SVG file${manifest.items.length === 1 ? "" : "s"} written to generated/.`,
  );
}

async function puppeteerLaunch() {
  const { default: puppeteer } = await import("puppeteer");
  return puppeteer.launch({
    executablePath: await findChrome(),
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars"],
  });
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
