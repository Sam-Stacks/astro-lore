import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const scriptPath = path.join(process.cwd(), "scripts", "skyfield-context.py");
const requirementsPath = path.join(process.cwd(), "requirements-skyfield.txt");

function runPython(code: string) {
  const raw = execFileSync("python3", ["-c", code], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024,
  });
  return JSON.parse(raw);
}

function runHarness(options: { birthTimeKnown: boolean; latitude?: number }) {
  const payload = {
    birthTimeKnown: options.birthTimeKnown,
    birthLocalDatetime: "2000-01-01T00:30",
    timezone: "America/New_York",
    latitude: options.latitude ?? 40.7128,
    longitude: -74.006,
    nowUtcIso: "2026-05-20T12:00:00.000Z",
  };
  const code = String.raw`
import contextlib
import importlib.util
import io
import json
import sys
import types

SCRIPT = ${JSON.stringify(scriptPath)}
PAYLOAD = json.loads(${JSON.stringify(JSON.stringify(payload))})

spec = importlib.util.spec_from_file_location("skyfield_context", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class FakeTime:
    def __init__(self, gmst):
        self.gmst = gmst
        self.ts = types.SimpleNamespace(tt_jd=lambda _tt: self)
        self.tt = 0

mod.load_timescale_and_ephemeris = lambda: (object(), {})
mod.skyfield_time = lambda _ts, _dt_utc: FakeTime(12.179677376209)
mod.retrograde_flag = lambda _eph, _planet, _t: False
mod.attach_timing_to_candidates = lambda *args, **kwargs: None

def fake_lon(_eph, body_name, _t):
    if body_name == "Moon":
        return 15.0
    return 15.0

mod.ecliptic_longitude_deg = fake_lon

stdin = io.StringIO(json.dumps(PAYLOAD))
stdout = io.StringIO()
stderr = io.StringIO()
status = 0
with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
    old_stdin = sys.stdin
    sys.stdin = stdin
    try:
        mod.main()
    except SystemExit as exc:
        status = int(exc.code or 0)
    finally:
        sys.stdin = old_stdin

print(json.dumps({"status": status, "stdout": stdout.getvalue(), "stderr": stderr.getvalue()}))
`;
  const result = runPython(code) as { status: number; stdout: string; stderr: string };
  return {
    ...result,
    output: result.stdout ? JSON.parse(result.stdout) : null,
  };
}

describe("skyfield internal house integration", () => {
  it("known birth time uses internal Ascendant math and preserves Skyfield Moon sign", () => {
    const result = runHarness({ birthTimeKnown: true });

    expect(result.status).toBe(0);
    expect(result.output.natal.risingSign).toBe("Libra");
    expect(result.output.natal.ascendantLongitude).toBeCloseTo(194.8124, 1);
    expect(result.output.diagnostics.housesProvider).toBe("internal");

    const moon = result.output.natal.placements.find(
      (p: { planet: string }) => p.planet === "Moon"
    );
    expect(moon).toMatchObject({
      sign: "Aries",
      degreesInSign: 15,
      house: 7,
    });
  });

  it("unknown birth time does not require houses and strips rising/houses", () => {
    const result = runHarness({ birthTimeKnown: false });

    expect(result.status).toBe(0);
    expect(result.output.natal.risingSign).toBeNull();
    expect(result.output.natal.ascendantLongitude).toBeNull();
    expect(result.output.diagnostics.housesProvider).toBeNull();
    expect(
      result.output.natal.placements.every((p: { house: number | null }) => p.house === null)
    ).toBe(true);
  });

  it("known birth time fails clearly when internal house calculation fails", () => {
    const result = runHarness({ birthTimeKnown: true, latitude: 91 });

    expect(result.status).toBe(4);
    expect(result.stderr).toContain("INTERNAL_HOUSES_FAILED");
  });

  it("calibrates internal Ascendant math against non-sensitive flatlib oracle fixtures", () => {
    const code = String.raw`
import importlib.util
import json

SCRIPT = ${JSON.stringify(scriptPath)}
spec = importlib.util.spec_from_file_location("skyfield_context", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

fixtures = [
    {"name": "nyc_2000_new_year", "gmst": 12.179677376209, "lat": 40.7128, "lon": -74.006, "expected": 194.812415},
    {"name": "london_1990_summer", "gmst": 4.564476369215, "lat": 51.5074, "lon": -0.1278, "expected": 164.742287},
    {"name": "la_1985_spring", "gmst": 2.621774117155, "lat": 34.0522, "lon": -118.2437, "expected": 16.927832},
    {"name": "sydney_1975_winter", "gmst": 9.88491563545, "lat": -33.8688, "lon": 151.2093, "expected": 24.792297},
    {"name": "tokyo_2010_autumn", "gmst": 1.316220458355, "lat": 35.6762, "lon": 139.6503, "expected": 236.976962},
]

out = []
for fixture in fixtures:
    ramc = (fixture["gmst"] * 15.0 + fixture["lon"]) % 360.0
    actual = mod.ascendant_longitude_from_ramc(ramc, fixture["lat"])
    sign, degree = mod.longitude_to_sign(actual)
    out.append({"name": fixture["name"], "actual": actual, "expected": fixture["expected"], "sign": sign, "degree": degree})

print(json.dumps(out))
`;
    const results = runPython(code) as Array<{ actual: number; expected: number }>;

    for (const result of results) {
      expect(result.actual).toBeCloseTo(result.expected, 1);
    }
  });

  it("does not keep flatlib in the production runtime path", () => {
    expect(readFileSync(requirementsPath, "utf8")).not.toContain("flatlib");
    expect(readFileSync(scriptPath, "utf8")).not.toContain("from flatlib");
  });

  it("limits expensive timing scans to top-ranked candidate triples", () => {
    const code = String.raw`
import importlib.util
import json
from datetime import datetime, timezone

SCRIPT = ${JSON.stringify(scriptPath)}
spec = importlib.util.spec_from_file_location("skyfield_context", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

calls = []

def fake_timing(_eph, _ts, transit_planet, _natal_lon, aspect_name, _now_utc, metrics=None):
    calls.append({"planet": transit_planet, "aspect": aspect_name})
    if metrics is not None:
        metrics["timingAttachSampleCount"] = metrics.get("timingAttachSampleCount", 0) + 1
    return {
        "activeFrom": "2026-01-01T00:00:00Z",
        "activeTo": "2026-12-31T00:00:00Z",
        "orbUsed": 6.0,
        "peakOrbUsed": 1.0,
        "aspectAngle": 0.0,
        "exactHitDates": [],
        "peakWindows": None,
        "isLongWave": False,
        "timingConfidence": "computed",
    }

mod.compute_transit_timing = fake_timing

candidates = [
    {"transitPlanet": "Moon", "natalTarget": "Jupiter", "aspect": "sextile", "orb": 0.1, "transitHouse": 1, "natalHouse": 1},
    {"transitPlanet": "Moon", "natalTarget": "Saturn", "aspect": "sextile", "orb": 0.2, "transitHouse": 1, "natalHouse": 1},
    {"transitPlanet": "Mercury", "natalTarget": "Jupiter", "aspect": "sextile", "orb": 0.3, "transitHouse": 1, "natalHouse": 1},
    {"transitPlanet": "Venus", "natalTarget": "Jupiter", "aspect": "sextile", "orb": 0.4, "transitHouse": 1, "natalHouse": 1},
    {"transitPlanet": "Mars", "natalTarget": "Jupiter", "aspect": "sextile", "orb": 0.5, "transitHouse": 1, "natalHouse": 1},
    {"transitPlanet": "Pluto", "natalTarget": "Mars", "aspect": "conjunction", "orb": 5.8, "transitHouse": 1, "natalHouse": 1},
    {"transitPlanet": "Neptune", "natalTarget": "Moon", "aspect": "conjunction", "orb": 5.7, "transitHouse": 1, "natalHouse": 1},
    {"transitPlanet": "Uranus", "natalTarget": "Sun", "aspect": "square", "orb": 5.6, "transitHouse": 1, "natalHouse": 1},
]

metrics = {}
mod.attach_timing_to_candidates(
    object(),
    object(),
    candidates,
    {"Jupiter": 10.0, "Saturn": 20.0, "Mars": 30.0, "Moon": 40.0, "Sun": 50.0},
    None,
    datetime(2026, 5, 20, tzinfo=timezone.utc),
    metrics,
)

timed = [
    f"{c['transitPlanet']}:{c['natalTarget']}:{c['aspect']}"
    for c in candidates
    if "timing" in c
]
print(json.dumps({"calls": calls, "timed": timed, "metrics": metrics}))
`;
    const result = runPython(code) as {
      calls: Array<{ planet: string; aspect: string }>;
      timed: string[];
      metrics: Record<string, number>;
    };

    expect(result.calls).toHaveLength(5);
    expect(result.timed).toContain("Pluto:Mars:conjunction");
    expect(result.timed).toContain("Neptune:Moon:conjunction");
    expect(result.timed).toContain("Uranus:Sun:square");
    expect(result.timed).not.toContain("Moon:Jupiter:sextile");
    expect(result.metrics.timingAttachCandidateCount).toBe(5);
    expect(result.metrics.timingAttachSkippedCount).toBe(3);
    expect(result.metrics.timingAttachSampleCount).toBe(5);
  });

  it("uses bounded sampling for long-wave timing windows", () => {
    const code = String.raw`
import importlib.util
import json
from datetime import datetime, timezone

SCRIPT = ${JSON.stringify(scriptPath)}
spec = importlib.util.spec_from_file_location("skyfield_context", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

NOW = datetime(2026, 5, 20, 12, 0, tzinfo=timezone.utc)

mod.skyfield_time = lambda _ts, dt_utc: dt_utc

def fake_lon(_eph, _body_name, dt_utc):
    days = (dt_utc - NOW).total_seconds() / 86400
    return (days * 0.005) % 360

mod.ecliptic_longitude_deg = fake_lon
metrics = {}
timing = mod.compute_transit_timing(object(), object(), "Pluto", 0.0, "conjunction", NOW, metrics)
print(json.dumps({"timing": timing, "metrics": metrics}))
`;
    const result = runPython(code) as {
      timing: {
        activeFrom: string;
        activeTo: string | null;
        exactHitDates: string[];
      };
      metrics: Record<string, number>;
    };

    expect(result.timing.activeFrom).toEqual(expect.any(String));
    expect(result.timing.activeTo).toEqual(expect.any(String));
    expect(result.timing.exactHitDates.some((iso) => iso.startsWith("2026-05-20"))).toBe(true);
    expect(result.metrics.timingAttachSampleCount).toBeLessThan(1000);
    expect(result.metrics.timingAttachCoarseSampleCount).toBeGreaterThan(0);
    expect(result.metrics.timingAttachRefinedSampleCount).toBeGreaterThan(0);
  });
});
