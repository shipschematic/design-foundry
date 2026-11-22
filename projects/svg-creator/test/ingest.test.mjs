import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  ingestSvg,
  reapplyMapping,
} from "../.layout/asset-kit/scripts/ingest.mjs";

const sourceSvg = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">',
  "<!-- fill=red is documentation -->",
  '<defs><linearGradient id="g"><stop stop-color="red"/></linearGradient></defs>',
  '<path id="p" fill="red" stroke="black"/>',
  "</svg>",
].join("");

async function fixture() {
  const dir = await mkdtemp(path.join(tmpdir(), "svg-ingest-"));
  const inputPath = path.join(dir, "foreign.svg");
  await writeFile(inputPath, sourceSvg, "utf8");
  return { dir, inputPath };
}

test("ingest writes original, canonical asset, and reviewable role map", async () => {
  const { dir, inputPath } = await fixture();
  const result = await ingestSvg({ inputPath, rootDir: dir });

  const original = await readFile(result.sourcePath, "utf8");
  const asset = await readFile(result.assetPath, "utf8");
  const roleMap = JSON.parse(await readFile(result.mapPath, "utf8"));

  assert.equal(original, sourceSvg);
  assert.match(asset, /<path id="p" fill="#BB9457" stroke="#432818"\/>/);
  assert.match(asset, /<stop stop-color="#BB9457"\/>/);
  assert.match(asset, /<!-- fill=red is documentation -->/);
  assert.equal(roleMap.mapping["#FF0000"], "accent");
  assert.equal(roleMap.mapping["#000000"], "ink");
  assert.equal(roleMap.source, "foreign.source.svg");
  assert.equal(roleMap.asset, "foreign.svg");
  assert.equal(roleMap.reviewed, false);
});

test("ingest dry run does not write files", async () => {
  const { dir, inputPath } = await fixture();
  const result = await ingestSvg({ inputPath, rootDir: dir, dryRun: true });

  await assert.rejects(readFile(result.assetPath, "utf8"), /ENOENT/);
  assert.equal(result.mapping.get("#FF0000"), "accent");
});

test("ingest refuses to overwrite an existing asset without force", async () => {
  const { dir, inputPath } = await fixture();
  await ingestSvg({ inputPath, rootDir: dir });

  await assert.rejects(
    () => ingestSvg({ inputPath, rootDir: dir }),
    /already exists/,
  );
});

test("force refuses to replace a changed preserved source", async () => {
  const { dir, inputPath } = await fixture();
  await ingestSvg({ inputPath, rootDir: dir });
  await writeFile(
    inputPath,
    '<svg xmlns="http://www.w3.org/2000/svg"><path fill="blue" stroke="black"/></svg>',
    "utf8",
  );

  await assert.rejects(
    () => ingestSvg({ inputPath, rootDir: dir, force: true }),
    /preserved source/,
  );
});

test("a reviewed role map can be reapplied without re-inference", async () => {
  const { dir, inputPath } = await fixture();
  const ingested = await ingestSvg({ inputPath, rootDir: dir });
  const roleMap = JSON.parse(await readFile(ingested.mapPath, "utf8"));
  roleMap.mapping["#FF0000"] = "midtone";
  roleMap.reviewed = true;
  await writeFile(ingested.mapPath, `${JSON.stringify(roleMap, null, 2)}\n`);

  await reapplyMapping({ mapPath: ingested.mapPath });

  const asset = await readFile(ingested.assetPath, "utf8");
  const updated = JSON.parse(await readFile(ingested.mapPath, "utf8"));
  assert.match(asset, /fill="#99582A"/);
  assert.doesNotMatch(asset, /fill="#BB9457"/);
  assert.equal(updated.reviewed, false);
});

test("reapply rejects map paths that escape its directory", async () => {
  const { dir } = await fixture();
  const mapPath = path.join(dir, "escape.roles.json");
  await writeFile(
    mapPath,
    JSON.stringify({
      source: "../outside.svg",
      asset: "escape.svg",
      mapping: { "#FF0000": "accent" },
    }),
    "utf8",
  );

  await assert.rejects(
    () => reapplyMapping({ mapPath }),
    /file names inside the map directory/,
  );
});

test("reapply refuses to write over its preserved source", async () => {
  const { dir } = await fixture();
  const mapPath = path.join(dir, "same.roles.json");
  await writeFile(
    mapPath,
    JSON.stringify({
      source: "same.svg",
      asset: "same.svg",
      mapping: { "#FF0000": "accent" },
    }),
    "utf8",
  );

  await assert.rejects(
    () => reapplyMapping({ mapPath }),
    /different files/,
  );
});

test("ingest warns when currentColor is inherited instead of mapped", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "svg-ingest-"));
  const inputPath = path.join(dir, "current.svg");
  await writeFile(
    inputPath,
    '<svg xmlns="http://www.w3.org/2000/svg"><path fill="currentColor"/><path fill="red" stroke="black"/></svg>',
    "utf8",
  );

  const result = await ingestSvg({ inputPath, rootDir: dir, dryRun: true });

  assert.ok(result.warnings.some((warning) => /currentColor/.test(warning)));
  assert.equal(result.mapping.get("#FF0000"), "accent");
});

test("ingest rejects alpha paint before writing anything", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "svg-ingest-"));
  const inputPath = path.join(dir, "alpha.svg");
  await writeFile(
    inputPath,
    '<svg xmlns="http://www.w3.org/2000/svg"><path fill="#ff000080"/></svg>',
    "utf8",
  );

  await assert.rejects(
    () => ingestSvg({ inputPath, rootDir: dir }),
    /alpha/i,
  );
});
