import path from "node:path";
import { runSkyfieldPython } from "@/lib/astro/providers/runSkyfieldPython";
import type { AstrologyContext, BirthFormInput } from "@/lib/astro/types";
import type { AstrologyProvider } from "@/lib/astro/providers/types";
import { geocodeBirthPlace } from "@/lib/location/geocodeBirthPlace";
import { getTimezoneForBirth } from "@/lib/location/getTimezoneForBirth";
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
    let geo;
    try {
      geo = await geocodeBirthPlace(input.birthPlace);
    } catch (e) {
      throw new SkyfieldAstrologyError(`Geocoding failed: ${(e as Error).message}`, "SKYFIELD_GEOCODING_FAILED");
    }
    if (geo.source === "stub") {
      throw new SkyfieldAstrologyError(
        "Geocoding is not configured (GEOAPIFY_API_KEY missing). Skyfield provider needs real coordinates.",
        "SKYFIELD_GEOCODING_NOT_CONFIGURED"
      );
    }

    let tz;
    try {
      tz = await getTimezoneForBirth(geo.latitude, geo.longitude, `${input.birthDate}T12:00:00.000Z`);
    } catch (e) {
      throw new SkyfieldAstrologyError(
        `Timezone lookup failed: ${(e as Error).message}`,
        "SKYFIELD_TIMEZONE_FAILED"
      );
    }
    if (tz.source === "stub") {
      throw new SkyfieldAstrologyError(
        "Timezone lookup is not configured (GOOGLE_TIMEZONE_API_KEY missing).",
        "SKYFIELD_TIMEZONE_NOT_CONFIGURED"
      );
    }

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

    const { stdout, stderr, code } = await runSkyfield(payload);
    if (code !== 0) {
      const mapped = skyfieldPythonExitToCode(code, stderr);
      throw new SkyfieldAstrologyError(
        stderr.trim() || `Skyfield process exited with code ${code}`,
        mapped
      );
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(stdout.trim());
    } catch {
      throw new SkyfieldAstrologyError(
        `Invalid JSON from skyfield-context.py: ${stdout.slice(0, 200)}`,
        "SKYFIELD_OUTPUT_INVALID"
      );
    }
    try {
      return normalizeSkyfieldContext(parsed, input);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes("SKYFIELD_NO_TRANSITS_FOUND")) {
        throw new SkyfieldAstrologyError(msg, "SKYFIELD_NO_TRANSITS_FOUND");
      }
      throw new SkyfieldAstrologyError(msg, "SKYFIELD_OUTPUT_INVALID");
    }
  },
};
