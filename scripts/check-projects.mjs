#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "projects.json"), "utf8"));
let failed = false;

for (const [name, project] of Object.entries(manifest.projects)) {
  const path = resolve(root, project.path);
  if (!existsSync(path)) {
    console.error(`MISSING ${name}: ${project.path}`);
    failed = true;
    continue;
  }
  console.log(`OK      ${name}: ${project.path}`);
}

if (failed) process.exit(1);
