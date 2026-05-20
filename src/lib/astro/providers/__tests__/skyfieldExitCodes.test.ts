import { describe, it, expect } from "vitest";
import { skyfieldPythonExitToCode } from "@/lib/astro/providers/skyfieldExitCodes";

describe("skyfieldPythonExitToCode", () => {
  it("maps nonzero exit to SKYFIELD_PYTHON_FAILED by default", () => {
    expect(skyfieldPythonExitToCode(1, "")).toBe("SKYFIELD_PYTHON_FAILED");
  });

  it("maps exit code 2 to SKYFIELD_EPHEMERIS_FAILED", () => {
    expect(skyfieldPythonExitToCode(2, "")).toBe("SKYFIELD_EPHEMERIS_FAILED");
  });

  it("maps stderr marker SKYFIELD_EPHEMERIS_FAILED", () => {
    expect(skyfieldPythonExitToCode(1, "SKYFIELD_EPHEMERIS_FAILED")).toBe("SKYFIELD_EPHEMERIS_FAILED");
  });

  it("maps exit code 3 to SKYFIELD_NO_TRANSITS_FOUND", () => {
    expect(skyfieldPythonExitToCode(3, "")).toBe("SKYFIELD_NO_TRANSITS_FOUND");
  });

  it("maps internal house failures to INTERNAL_HOUSES_FAILED", () => {
    expect(skyfieldPythonExitToCode(4, "")).toBe("INTERNAL_HOUSES_FAILED");
    expect(skyfieldPythonExitToCode(1, "INTERNAL_HOUSES_FAILED: boom")).toBe(
      "INTERNAL_HOUSES_FAILED"
    );
  });
});
