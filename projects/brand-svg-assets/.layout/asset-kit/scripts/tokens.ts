import { readFile } from "node:fs/promises";
import path from "node:path";
import fg from "fast-glob";
import { z } from "zod";
import { mixHex } from "./color.ts";
import type { FlatTokens, ThemeTokens, TokenNode } from "./types.ts";

const tokenNodeSchema = z.object({
  $type: z.string().min(1),
  $value: z.unknown(),
});

const tokenTreeSchema: z.ZodType<Record<string, unknown>> = z.lazy(() =>
  z.record(
    z.union([tokenNodeSchema, tokenTreeSchema, z.string(), z.number()]),
  ),
);

const kitSchema = z
  .object({
    name: z.string().min(1),
    displayName: z.string().optional(),
    default: z.boolean().optional(),
  })
  .passthrough();

const semanticSlotSchema = z
  .object({
    $type: z.string().min(1),
    $description: z.string().optional(),
    required: z.boolean().optional(),
    fallback: z.unknown().optional(),
  })
  .passthrough();

const semanticSchema = z
  .object({
    color: z.record(semanticSlotSchema),
    font: z.record(semanticSlotSchema).optional(),
    opacity: z.record(semanticSlotSchema).optional(),
  })
  .passthrough();

const mapSchema = z
  .object({
    color: z.record(z.unknown()).optional(),
    font: z.record(z.unknown()).optional(),
    opacity: z.record(z.unknown()).optional(),
  })
  .passthrough();

type SemanticSchema = z.infer<typeof semanticSchema>;
type MapSchema = z.infer<typeof mapSchema>;
type SlotSchema = z.infer<typeof semanticSlotSchema>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, "utf8")) as unknown;
}

function flatten(
  tree: Record<string, unknown>,
  prefix: string,
  output: FlatTokens = {},
): FlatTokens {
  for (const [key, value] of Object.entries(tree)) {
    if (key.startsWith("$") || !isRecord(value)) continue;

    const tokenPath = prefix ? `${prefix}.${key}` : key;

    if ("$value" in value) {
      output[tokenPath] = value as TokenNode;
    } else {
      flatten(value, tokenPath, output);
    }
  }

  return output;
}

function resolveBrandValue(
  value: unknown,
  pool: FlatTokens,
  trail: Set<string>,
): string {
  if (typeof value === "number") return String(value);

  if (Array.isArray(value)) return value.map((item) => String(item)).join(", ");

  if (typeof value !== "string") {
    throw new Error(`Unsupported token value: ${String(value)}`);
  }

  const mix = /^color-mix\(\s*in\s+srgb\s*,\s*\{([^}]+)\}\s+(\d+(?:\.\d+)?)%\s*,\s*\{([^}]+)\}(?:\s+(\d+(?:\.\d+)?)%)?\s*\)$/.exec(
    value,
  );

  if (mix) {
    const first = resolveBrandValue(`{${mix[1]}}`, pool, trail);
    const second = resolveBrandValue(`{${mix[3]}}`, pool, trail);
    const percent = Number(mix[2]);
    return mixHex(first, second, percent);
  }

  const alias = /^\{([^}]+)\}$/.exec(value);
  if (!alias) return value;

  const tokenPath = alias[1];
  if (!tokenPath) throw new Error(`Empty token alias: ${value}`);
  if (trail.has(tokenPath)) {
    throw new Error(`Circular token alias: ${tokenPath}`);
  }

  const node = pool[tokenPath];
  if (!node) throw new Error(`Unknown token alias: ${tokenPath}`);

  return resolveBrandValue(
    node.$value,
    pool,
    new Set([...trail, tokenPath]),
  );
}

function resolveGroup(
  group: string,
  slots: Record<string, SlotSchema>,
  mapping: Record<string, unknown>,
  brandPool: FlatTokens,
): Record<string, string> {
  const resolved: Record<string, string> = {};
  const resolving = new Set<string>();

  const resolveSlot = (slot: string): string => {
    if (resolved[slot] !== undefined) return resolved[slot];
    if (resolving.has(slot)) throw new Error(`Circular semantic fallback: ${slot}`);

    resolving.add(slot);

    const contract = slots[slot];
    let raw = mapping[slot];

    if (raw === undefined) raw = contract?.fallback;
    if (raw === undefined) throw new Error(`Missing required semantic slot: ${group}.${slot}`);

    let value: string;

    if (
      typeof raw === "string" &&
      /^[A-Za-z][A-Za-z0-9-]*$/.test(raw) &&
      slots[raw] !== undefined
    ) {
      value = resolveSlot(raw);
    } else {
      value = resolveBrandValue(raw, brandPool, new Set());
    }

    resolved[slot] = value;
    resolving.delete(slot);
    return value;
  };

  for (const slot of Object.keys(slots)) resolveSlot(slot);

  return resolved;
}

export async function loadSemanticContract(kitDir: string): Promise<SemanticSchema> {
  const file = path.join(kitDir, "tokens/semantic.json");
  return semanticSchema.parse(await readJson(file));
}

export async function loadBrands(kitDir: string): Promise<ThemeTokens[]> {
  const semantic = await loadSemanticContract(kitDir);
  const kitFiles = await fg("tokens/brands/*/kit.json", {
    cwd: kitDir,
    absolute: true,
  });

  if (kitFiles.length === 0) {
    throw new Error(`No brands found in ${path.join(kitDir, "tokens/brands")}`);
  }

  const groups: Array<[string, Record<string, SlotSchema>]> = [
    ["color", semantic.color],
    ["font", semantic.font ?? {}],
    ["opacity", semantic.opacity ?? {}],
  ];

  const brands: ThemeTokens[] = [];

  for (const kitFile of kitFiles.sort()) {
    const brandDir = path.dirname(kitFile);
    const id = path.basename(brandDir);
    const kit = kitSchema.parse(await readJson(kitFile));
    const tokenTree = tokenTreeSchema.parse(
      await readJson(path.join(brandDir, "tokens.json")),
    );
    const map = mapSchema.parse(await readJson(path.join(brandDir, "map.json")));
    const brandPool = flatten(tokenTree, "");
    const resolved: Record<string, Record<string, string>> = {};

    for (const [group, slots] of groups) {
      resolved[group] = resolveGroup(
        group,
        slots,
        (map[group as keyof MapSchema] ?? {}) as Record<string, unknown>,
        brandPool,
      );
    }

    brands.push({
      id,
      name: kit.displayName ?? kit.name,
      default: kit.default ?? false,
      color: resolved.color ?? {},
      font: resolved.font ?? {},
      opacity: resolved.opacity ?? {},
      dimension: {},
    });
  }

  return brands.sort(
    (a, b) => Number(b.default) - Number(a.default) || a.id.localeCompare(b.id),
  );
}
