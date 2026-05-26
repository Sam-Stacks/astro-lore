import path from "node:path";
import { runSkyfieldPython } from "@/lib/astro/providers/runSkyfieldPython";
import type { AstrologyContext, BirthFormInput } from "@/lib/astro/types";
import type { AstrologyProvider } from "@/lib/astro/providers/types";
import { resolveSkyfieldBirthLocation } from "@/lib/astro/providers/resolveSkyfieldBirthLocation";
import { normalizeSkyfieldContext } from "@/lib/astro/skyfield/normalizeSkyfieldContext";
import {
  skyfieldPythonExitToCode,
  type SkyfieldAstrologyErrorCode,
} from "@/lib/astro/providers/skyfieldExitCodes";

export type { SkyfieldAstrologyErrorCode };

export class SkyfieldAstrologyError extends Error {
  constructor(
    message: string,
    public readonly code: SkyfieldAstrologyErrorCode
  ) {
    super(message);
    this.name = "SkyfieldAstrologyError";
  }
}

function scriptPath(): string {
  return path.join(/*turbopackIgnore: true*/ process.cwd(), "scripts", "skyfield-context.py");
}

function pythonCmd(): string {
  return process.env.SKYFIELD_PYTHON?.trim() || "python3";
}

function nowMs() {
  return Date.now();
}

function elapsedMs(startedAt: number) {
  return Math.max(0, nowMs() - startedAt);
}

function logSkyfieldTiming(payload: Record<string, unknown>) {
  console.info(`[astro-lore:skyfield-timing] ${JSON.stringify(payload)}`);
}

function mapResolveLocationError(e: unknown): never {
  if (e instanceof SkyfieldAstrologyError) throw e;
  const m = e instanceof Error ? e.message : String(e);
  if (m.startsWith("SKYFIELD_GEOCODING_NOT_CONFIGURED:")) {
    throw new SkyfieldAstrologyError(m.replace(/^SKYFIELD_GEOCODING_NOT_CONFIGURED:\s*/, ""), "SKYFIELD_GEOCODING_NOT_CONFIGURED");
  }
  if (m.startsWith("SKYFIELD_GEOCODING_FAILED:")) {
    throw new SkyfieldAstrologyError(m.replace(/^SKYFIELD_GEOCODING_FAILED:\s*/, ""), "SKYFIELD_GEOCODING_FAILED");
  }
  if (m.startsWith("SKYFIELD_TIMEZONE_NOT_CONFIGURED:")) {
    throw new SkyfieldAstrologyError(m.replace(/^SKYFIELD_TIMEZONE_NOT_CONFIGURED:\s*/, ""), "SKYFIELD_TIMEZONE_NOT_CONFIGURED");
  }
  if (m.startsWith("SKYFIELD_TIMEZONE_FAILED:")) {
    throw new SkyfieldAstrologyError(m.replace(/^SKYFIELD_TIMEZONE_FAILED:\s*/, ""), "SKYFIELD_TIMEZONE_FAILED");
  }
  throw new SkyfieldAstrologyError(m, "SKYFIELD_GEOCODING_FAILED");
}

async function runSkyfield(payload: Record<string, unknown>): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise((resolve, reject) => {
    const py = runSkyfieldPython(pythonCmd(), [scriptPath()], {
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env },
    });
    let stdout = "";
    let stderr = "";
    py.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    py.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    py.on("error", reject);
    py.stdin.write(JSON.stringify(payload));
    py.stdin.end();
    py.on("close", (code) => {
      resolve({ stdout, stderr, code: code ?? 1 });
    });
  });
}

export const skyfieldProvider: AstrologyProvider = {
  name: "skyfield",
  async fetchContext(input: BirthFormInput): Promise<AstrologyContext> {
    const totalStartedAt = nowMs();
    let locationMs = 0;
    let pythonMs = 0;
    let normalizeMs = 0;
    let resolution: Awaited<ReturnType<typeof resolveSkyfieldBirthLocation>>;
    const locationStartedAt = nowMs();
    try {
      resolution = await resolveSkyfieldBirthLocation(input);
    } catch (e) {
      locationMs = elapsedMs(locationStartedAt);
      logSkyfieldTiming({
        status: "location_failed",
        locationMs: Math.round(locationMs),
        totalMs: Math.round(elapsedMs(totalStartedAt)),
      });
      mapResolveLocationError(e);
    }
    locationMs = elapsedMs(locationStartedAt);
    const { geo, tz } = resolution;

    const birthTimeKnown = !input.birthTimeUnknown;
    const wallTime =
      input.birthTimeUnknown || !input.birthTime || input.birthTime.length < 5
        ? "12:00"
        : input.birthTime.slice(0, 5);
    const birthLocalDatetime = `${input.birthDate}T${wallTime}`;

    const payload = {
      birthTimeKnown,
      birthLocalDatetime,
      timezone: tz.timezoneId,
      latitude: geo.latitude,
      longitude: geo.longitude,
      nowUtcIso: new Date().toISOString(),
    };

    const pythonStartedAt = nowMs();
    const { stdout, stderr, code } = await runSkyfield(payload);
    pythonMs = elapsedMs(pythonStartedAt);
    if (code !== 0) {
      const mapped = skyfieldPythonExitToCode(code, stderr);
      logSkyfieldTiming({
        status: "python_failed",
        locationMs: Math.round(locationMs),
        pythonMs: Math.round(pythonMs),
        totalMs: Math.round(elapsedMs(totalStartedAt)),
        skippedGeocode: resolution.skippedGeocode,
        skippedTimezoneApi: resolution.skippedTimezoneApi,
        code: mapped,
      });
      throw new SkyfieldAstrologyError(
        stderr.trim() || `Skyfield process exited with code ${code}`,
        mapped
      );
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(stdout.trim());
    } catch {
      logSkyfieldTiming({
        status: "parse_failed",
        locationMs: Math.round(locationMs),
        pythonMs: Math.round(pythonMs),
        totalMs: Math.round(elapsedMs(totalStartedAt)),
        skippedGeocode: resolution.skippedGeocode,
        skippedTimezoneApi: resolution.skippedTimezoneApi,
      });
      throw new SkyfieldAstrologyError(
        `Invalid JSON from skyfield-context.py: ${stdout.slice(0, 200)}`,
        "SKYFIELD_OUTPUT_INVALID"
      );
    }
    try {
      const normalizeStartedAt = nowMs();
      const rankLimit = (() => {
        const n = Number(process.env.SKYFIELD_RANK_LIMIT);
        return Number.isFinite(n) ? Math.min(50, Math.max(1, Math.floor(n))) : 3;
      })();
      const context = normalizeSkyfieldContext(parsed, input, { rankLimit });
      normalizeMs = elapsedMs(normalizeStartedAt);
      logSkyfieldTiming({
        status: "ok",
        locationMs: Math.round(locationMs),
        pythonMs: Math.round(pythonMs),
        normalizeMs: Math.round(normalizeMs),
        totalMs: Math.round(elapsedMs(totalStartedAt)),
        skippedGeocode: resolution.skippedGeocode,
        skippedTimezoneApi: resolution.skippedTimezoneApi,
      });
      return context;
    } catch (e) {
      const msg = (e as Error).message;
      logSkyfieldTiming({
        status: "normalize_failed",
        locationMs: Math.round(locationMs),
        pythonMs: Math.round(pythonMs),
        normalizeMs: Math.round(normalizeMs),
        totalMs: Math.round(elapsedMs(totalStartedAt)),
        skippedGeocode: resolution.skippedGeocode,
        skippedTimezoneApi: resolution.skippedTimezoneApi,
      });
      if (msg.includes("SKYFIELD_NO_TRANSITS_FOUND")) {
        throw new SkyfieldAstrologyError(msg, "SKYFIELD_NO_TRANSITS_FOUND");
      }
      throw new SkyfieldAstrologyError(msg, "SKYFIELD_OUTPUT_INVALID");
    }
  },
};
