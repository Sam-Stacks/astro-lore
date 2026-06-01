import { createHash } from "crypto";

type CanonicalOptions = {
  omitKeys?: readonly string[];
};

type CanonicalValue =
  | null
  | string
  | number
  | boolean
  | CanonicalValue[]
  | { [key: string]: CanonicalValue };

const DEFAULT_OMIT_KEYS = new Set([
  "birthDate",
  "birthTime",
  "birthPlace",
  "birthCity",
  "birthLocation",
  "coordinates",
  "latitude",
  "longitude",
  "lat",
  "lng",
  "lon",
  "name",
  "rawInput",
]);

const NUMBER_PRECISION = 6;

export function canonicalizeChartFacts(
  value: unknown,
  options: CanonicalOptions = {}
): CanonicalValue | undefined {
  return canonicalizeValue(value, omitKeysFor(options));
}

export function stringifyCanonicalChartFacts(value: unknown, options: CanonicalOptions = {}) {
  return JSON.stringify(canonicalizeChartFacts(value, options)) ?? "null";
}

export function hashCanonicalChartFacts(value: unknown, options: CanonicalOptions = {}) {
  return createHash("sha256")
    .update(stringifyCanonicalChartFacts(value, options))
    .digest("hex");
}

function canonicalizeValue(value: unknown, omitKeys: Set<string>): CanonicalValue | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") return canonicalizeNumber(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeValue(item, omitKeys) ?? null);
  }
  if (isRecord(value)) {
    return Object.keys(value)
      .sort()
      .reduce<{ [key: string]: CanonicalValue }>((canonical, key) => {
        if (omitKeys.has(key)) return canonical;
        const canonicalValue = canonicalizeValue(value[key], omitKeys);
        if (canonicalValue !== undefined) {
          canonical[key] = canonicalValue;
        }
        return canonical;
      }, {});
  }
  return String(value);
}

function canonicalizeNumber(value: number) {
  if (!Number.isFinite(value)) return null;
  const normalized = Number(value.toFixed(NUMBER_PRECISION));
  return Object.is(normalized, -0) ? 0 : normalized;
}

function omitKeysFor(options: CanonicalOptions) {
  return new Set([...DEFAULT_OMIT_KEYS, ...(options.omitKeys ?? [])]);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
