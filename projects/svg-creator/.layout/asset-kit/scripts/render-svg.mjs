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

const kitDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rootDir = path.resolve(kitDir, "../..");
const assetsDir = path.join(rootDir, "assets");
const outRoot = path.join(rootDir, "generated");
const cssPath = path.join(kitDir, "styles", "themes.generated.css");
const globalCssPath = path.join(kitDir, "styles", "global.css");

const args = process.argv.slice(2);
const brandIndex = args.indexOf("--brand");
const onlyBrand = brandIndex === -1 ? null : args[brandIndex + 1];

const COLOR_MAP = [
  { hex: "#432818", cssVar: "--brand-espresso", fallback: "#432818" },
  { hex: "#6f1d1b", cssVar: "--brand-maroon", fallback: "#6F1D1B" },
  { hex: "#99582a", cssVar: "--brand-rust", fallback: "#99582A" },
  { hex: "#bb9457", cssVar: "--brand-harvest", fallback: "#BB9457" },
  { hex: "#efe3d2", cssVar: "--brand-wheat", fallback: "#EFE3D2" },
];

function colorVar(hex) {
  const entry = COLOR_MAP.find((item) => item.hex === hex.toLowerCase());
  return entry ? `var(${entry.cssVar}, ${entry.fallback})` : null;
}

function tokenizeMarkup(markup) {
  const attributePattern =
    /\b(fill|stroke|stop-color|flood-color|color)="(#[0-9A-Fa-f]{6})"/g;
  const stylePattern =
    /\b(fill|stroke|stop-color|flood-color)\s*:\s*(#[0-9A-Fa-f]{6})/g;

  const swap = (part) =>
    part
      .replace(attributePattern, (match, attribute, hex) => {
        const replacement = colorVar(hex);
        return replacement ? `${attribute}="${replacement}"` : match;
      })
      .replace(stylePattern, (match, attribute, hex) => {
        const replacement = colorVar(hex);
        return replacement ? `${attribute}: ${replacement}` : match;
      });

  // Never touch comments: `var(--...)` would introduce `--` inside XML comments.
  return markup
    .split(/(<!--[\s\S]*?-->)/g)
    .map((part, index) => (index % 2 === 1 ? part : swap(part)))
    .join("");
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
        const base = direct || String(fallback ?? "").trim();
        return base.includes("var(") ? resolveValue(base, depth + 1) : base;
      });
    };

    for (const element of document.querySelectorAll("*")) {
      for (const attribute of [...element.attributes]) {
        if (!attribute.value.includes("var(--")) continue;
        element.setAttribute(attribute.name, resolveValue(attribute.value));
      }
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

async function main() {
  await waitForReady();

  const selectedBrands = await brands();
  if (selectedBrands.length === 0) throw new Error("No brands selected.");

  const sourceFiles = await fg("assets/**/*.svg", {
    cwd: rootDir,
    absolute: true,
  });
  if (sourceFiles.length === 0) throw new Error("No source SVGs found.");

  const sources = await Promise.all(
    sourceFiles.map(async (file) => ({
      relativePath: path.relative(assetsDir, file).split(path.sep).join("/"),
      markup: await fs.readFile(file, "utf8"),
    })),
  );

  const themesCss = await fs.readFile(cssPath, "utf8");
  const globalCss = (await fs.readFile(globalCssPath, "utf8")).replace(
    /^@import\s+["']\.\/themes\.generated\.css["'];?\s*$/m,
    "",
  );
  const css = `${themesCss}\n${globalCss}`;

  const browser = await puppeteerLaunch();
  const manifest = {
    generatedAt: new Date().toISOString(),
    brands: selectedBrands,
    items: [],
  };

  await fs.rm(outRoot, { recursive: true, force: true });
  await fs.mkdir(outRoot, { recursive: true });

  try {
    for (const brand of selectedBrands) {
      const html = `<!doctype html><html data-brand="${brand.id}"><head><meta charset="utf-8"><style>${css}</style></head><body style="margin:0">${sources
        .map((source) =>
          tokenizeMarkup(source.markup).replace(
            /<svg\b/,
            `<svg data-asset="${source.relativePath}"`,
          ),
        )
        .join("\n")}</body></html>`;

      const page = await browser.newPage();
      try {
        await page.setContent(html, { waitUntil: "load" });
        await resolveCssVariables(page);

        for (const source of sources) {
          const markup = await extractSvg(page, source.relativePath);
          const optimized = optimize(markup, { multipass: true }).data;
          const outputPath = path.join(outRoot, brand.id, source.relativePath);

          await fs.mkdir(path.dirname(outputPath), { recursive: true });
          await fs.writeFile(outputPath, `${optimized}\n`, "utf8");

          manifest.items.push({
            id: path.basename(source.relativePath, ".svg"),
            brand: brand.id,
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
