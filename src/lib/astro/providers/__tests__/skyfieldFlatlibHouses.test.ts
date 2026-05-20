import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";

const scriptPath = path.join(process.cwd(), "scripts", "skyfield-context.py");

function runHarness(options: {
  birthTimeKnown: boolean;
  installFlatlib?: "ok" | "fail" | "absent";
}) {
  const payload = {
    birthTimeKnown: options.birthTimeKnown,
    birthLocalDatetime: "2000-01-01T00:30",
    timezone: "America/New_York",
    latitude: 40.7128,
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
INSTALL_FLATLIB = ${JSON.stringify(options.installFlatlib ?? "absent")}

def install_fake_flatlib(mode):
    flatlib = types.ModuleType("flatlib")
    const = types.ModuleType("flatlib.const")
    const.ASC = "Asc"
    const.HOUSES_WHOLE_SIGN = "Whole Sign"
    chart_mod = types.ModuleType("flatlib.chart")
    datetime_mod = types.ModuleType("flatlib.datetime")
    geopos_mod = types.ModuleType("flatlib.geopos")

    class Datetime:
        def __init__(self, date, time=0, utcoffset=0):
            self.date = date
            self.time = time
            self.utcoffset = utcoffset

    class GeoPos:
        def __init__(self, lat, lon):
            self.lat = lat
            self.lon = lon

    class Chart:
        def __init__(self, date, pos, **kwargs):
            if mode == "fail":
                raise RuntimeError("flatlib exploded")
            self.date = date
            self.pos = pos
            self.kwargs = kwargs

        def getAngle(self, _id):
            return types.SimpleNamespace(lon=65.5)

    chart_mod.Chart = Chart
    datetime_mod.Datetime = Datetime
    geopos_mod.GeoPos = GeoPos
    sys.modules["flatlib"] = flatlib
    sys.modules["flatlib.const"] = const
    sys.modules["flatlib.chart"] = chart_mod
    sys.modules["flatlib.datetime"] = datetime_mod
    sys.modules["flatlib.geopos"] = geopos_mod

if INSTALL_FLATLIB != "absent":
    install_fake_flatlib(INSTALL_FLATLIB)

spec = importlib.util.spec_from_file_location("skyfield_context", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class FakeTs:
    def from_datetime(self, dt):
        return dt

mod.load_timescale_and_ephemeris = lambda: (FakeTs(), {})
mod.skyfield_time = lambda ts, dt_utc: dt_utc
mod.retrograde_flag = lambda eph, planet, t: False
mod.attach_timing_to_candidates = lambda *args, **kwargs: None

def fake_lon(eph, body_name, t):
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
  const raw = execFileSync("python3", ["-c", code], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024,
  });
  const result = JSON.parse(raw) as { status: number; stdout: string; stderr: string };
  return {
    ...result,
    output: result.stdout ? JSON.parse(result.stdout) : null,
  };
}

describe("skyfield flatlib house integration", () => {
  it("known birth time uses flatlib for rising sign and preserves Skyfield Moon sign", () => {
    const result = runHarness({ birthTimeKnown: true, installFlatlib: "ok" });

    expect(result.status).toBe(0);
    expect(result.output.natal.risingSign).toBe("Gemini");
    expect(result.output.natal.ascendantLongitude).toBe(65.5);

    const moon = result.output.natal.placements.find(
      (p: { planet: string }) => p.planet === "Moon"
    );
    expect(moon).toMatchObject({
      sign: "Aries",
      degreesInSign: 15,
      house: 11,
    });
  });

  it("unknown birth time does not require flatlib and strips rising/houses", () => {
    const result = runHarness({ birthTimeKnown: false, installFlatlib: "absent" });

    expect(result.status).toBe(0);
    expect(result.output.natal.risingSign).toBeNull();
    expect(result.output.natal.ascendantLongitude).toBeNull();
    expect(
      result.output.natal.placements.every((p: { house: number | null }) => p.house === null)
    ).toBe(true);
  });

  it("known birth time fails clearly when flatlib house calculation fails", () => {
    const result = runHarness({ birthTimeKnown: true, installFlatlib: "fail" });

    expect(result.status).toBe(4);
    expect(result.stderr).toContain("FLATLIB_HOUSES_FAILED");
  });
});
