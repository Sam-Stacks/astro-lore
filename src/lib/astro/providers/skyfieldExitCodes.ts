export type SkyfieldAstrologyErrorCode =
  | "SKYFIELD_PYTHON_FAILED"
  | "SKYFIELD_OUTPUT_INVALID"
  | "SKYFIELD_EPHEMERIS_FAILED"
  | "SKYFIELD_GEOCODING_FAILED"
  | "SKYFIELD_GEOCODING_NOT_CONFIGURED"
  | "SKYFIELD_TIMEZONE_FAILED"
  | "SKYFIELD_TIMEZONE_NOT_CONFIGURED"
  | "INTERNAL_HOUSES_FAILED"
  | "SKYFIELD_NO_TRANSITS_FOUND";

/** Maps Python process exit + stderr markers to API error codes. */
export function skyfieldPythonExitToCode(exitCode: number, stderr: string): SkyfieldAstrologyErrorCode {
  if (stderr.includes("SKYFIELD_EPHEMERIS_FAILED") || exitCode === 2) return "SKYFIELD_EPHEMERIS_FAILED";
  if (stderr.includes("SKYFIELD_NO_TRANSITS_FOUND") || exitCode === 3) return "SKYFIELD_NO_TRANSITS_FOUND";
  if (stderr.includes("INTERNAL_HOUSES_FAILED") || exitCode === 4) return "INTERNAL_HOUSES_FAILED";
  if (stderr.includes("SKYFIELD_OUTPUT_INVALID")) return "SKYFIELD_OUTPUT_INVALID";
  if (stderr.includes("SKYFIELD_TIMEZONE_FAILED")) return "SKYFIELD_TIMEZONE_FAILED";
  return "SKYFIELD_PYTHON_FAILED";
}
