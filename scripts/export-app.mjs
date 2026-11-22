#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, rmSync, cpSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "projects.json"), "utf8"));
const projects = manifest.projects;
const args = process.argv.slice(2);
const listOnly = args.includes("--list");
const zip = args.includes("--zip");
const slug = args.find((arg) => !arg.startsWith("--"));

const skipNames = new Set([
  ".git",
  "node_modules",
  ".venv",
  ".venv-linux",
  "venv",
  "manim_env",
  "dist",
  "out",
  ".next",
  ".astro",
  ".firebase",
  ".codegraph",
  "__pycache__",
  ".pytest_cache",
  ".mypy_cache",
  ".ruff_cache",
  ".cache",
  "exports",
  ".DS_Store",
  ".env",
  ".env.local",
  ".env.development.local",
  ".env.production.local",
]);

function usage() {
  console.log("Usage: node scripts/export-app.mjs <project> [--zip]");
  console.log("       node scripts/export-app.mjs --list");
  console.log("");
  console.log("Projects:");
  for (const [name, project] of Object.entries(projects)) {
    console.log(`  ${name.padEnd(30)} ${project.path}`);
  }
}

if (listOnly) {
  usage();
  process.exit(0);
}

if (!slug || !projects[slug]) {
  usage();
  process.exit(1);
}

const project = projects[slug];
const source = resolve(root, project.path);
const exportsDir = resolve(root, "exports");
const destination = resolve(exportsDir, slug);
const archive = `${destination}.tar.gz`;

if (!existsSync(source)) {
  console.error(`Missing project path: ${project.path}`);
  process.exit(1);
}

const projectExcludes = new Set(project.exclude ?? []);
const shouldCopy = (sourcePath) => {
  const rel = relative(source, sourcePath);
  if (!rel) return true;
  const name = basename(sourcePath);
  if (skipNames.has(name)) return false;
  if (name.endsWith(".log")) return false;
  return !projectExcludes.has(rel.split(/[\\/]/)[0]);
};

rmSync(destination, { recursive: true, force: true });
rmSync(archive, { force: true });
mkdirSync(exportsDir, { recursive: true });
mkdirSync(destination, { recursive: true });

cpSync(source, destination, { recursive: true, filter: shouldCopy });

const exportNote = [
  `# ${slug}`,
  "",
  `- Source: ${project.source ?? "local project"}`,
  `- Path in monorepo: ${project.path}`,
  `- Type: ${project.type}`,
  ...(project.packageManager ? [`- Package manager: ${project.packageManager}`] : []),
  `- Exported: ${new Date().toISOString()}`,
  "",
  "Dependencies, environments, build output, caches, and local secrets are excluded.",
  "Read the project README before installing.",
  "",
].join("\n");
writeFileSync(join(destination, "EXPORT.md"), exportNote);

if (zip) {
  const result = spawnSync("tar", ["-czf", archive, "-C", exportsDir, slug], {
    stdio: "inherit",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log(`Exported ${slug}`);
console.log(`  ${destination}`);
if (zip) console.log(`  ${archive}`);
