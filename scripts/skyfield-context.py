#!/usr/bin/env python3
"""
Skyfield-only natal + transit calculator for Astro Lore.
Reads JSON from stdin, writes JSON to stdout. Logs to stderr only.
No network, no OpenAI, no prose.

Input (from Node skyfieldProvider):
{
  "birthTimeKnown": true|false,
  "birthLocalDatetime": "YYYY-MM-DDTHH:mm",
  "timezone": "IANA",
  "latitude": number,
  "longitude": number,
  "nowUtcIso": "ISO8601 Zulu"
}

Output:
{
  "version": 1,
  "birthTimeKnown": bool,
  "natal": { "placements": [...], "ascendantLongitude": number|null, "risingSign": string|null },
  "transit": { "placements": [...] },
  "candidates": [
    { "transitPlanet", "natalTarget", "aspect", "orb", "transitHouse", "natalHouse", "applying": null }
  ]
}
"""

from __future__ import annotations

import json
import math
import sys
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

# --- Constants aligned with Astro Lore / old script orbs (degrees) ---
ASPECTS = (
    ("conjunction", 0.0, 6.0),
    ("sextile", 60.0, 4.0),
    ("square", 90.0, 5.0),
    ("trine", 120.0, 5.0),
    ("opposition", 180.0, 6.0),
)

PLANETS = (
    "Sun",
    "Moon",
    "Mercury",
    "Venus",
    "Mars",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
    "Pluto",
)

SIGNS = (
    "Aries",
    "Taurus",
    "Gemini",
    "Cancer",
    "Leo",
    "Virgo",
    "Libra",
    "Scorpio",
    "Sagittarius",
    "Capricorn",
    "Aquarius",
    "Pisces",
)

OBLIQUITY_DEG = 23.4392911  # approximate mean obliquity J2000-era charts


def log_err(msg: str) -> None:
    print(msg, file=sys.stderr)


def longitude_to_sign(lon: float) -> tuple[str, float]:
    lon = lon % 360.0
    idx = int(lon // 30) % 12
    deg_in = lon % 30.0
    return SIGNS[idx], deg_in


def angle_distance(a: float, b: float) -> float:
    d = (a - b) % 360.0
    if d > 180.0:
        d = 360.0 - d
    return d


def ascendant_longitude(ramc_deg: float, lat_deg: float, eps_deg: float = OBLIQUITY_DEG) -> float:
    """Ecliptic longitude of the Ascendant (tropical), RAMC and latitude in degrees."""
    ramc = math.radians(ramc_deg % 360.0)
    lat = math.radians(lat_deg)
    eps = math.radians(eps_deg)
    y = math.cos(ramc)
    x = -(math.sin(ramc) * math.cos(eps) + math.tan(lat) * math.sin(eps))
    asc = math.degrees(math.atan2(y, x))
    return asc % 360.0


def whole_sign_house(planet_lon: float, asc_lon: float) -> int:
    """Whole sign: house 1 = Ascendant's sign; each subsequent sign is next house."""
    p_idx = int(planet_lon % 360.0 // 30) % 12
    a_idx = int(asc_lon % 360.0 // 30) % 12
    return (p_idx - a_idx) % 12 + 1


def load_timescale_and_ephemeris():
    import os

    from skyfield.api import Loader, load

    root = os.environ.get("SKYFIELD_EPHEMERIS_DIR", "").strip()
    try:
        if root:
            loader = Loader(root)
            return loader.timescale(), loader("de421.bsp")
        return load.timescale(), load("de421.bsp")
    except Exception as e:  # noqa: BLE001
        log_err(f"SKYFIELD_EPHEMERIS_FAILED: {e}")
        sys.exit(2)


def skyfield_time(ts, dt_utc: datetime):
    """Skyfield time from aware UTC datetime."""
    return ts.from_datetime(dt_utc.astimezone(timezone.utc))


def ecliptic_longitude_deg(eph, body_name: str, t) -> float:
    earth = eph["earth"]
    if body_name == "Sun":
        body = eph["sun"]
    elif body_name == "Moon":
        body = eph["moon"]
    else:
        body = eph[f"{body_name.lower()} barycenter"]
    ast = earth.at(t).observe(body).apparent()
    _lat, lon, _dist = ast.ecliptic_latlon(epoch="date")
    return lon.degrees % 360.0


def retrograde_flag(eph, planet: str, t) -> bool:
    """Finite-difference on geocentric ecliptic longitude."""
    earth = eph["earth"]

    def lon_g(tt, pname: str):
        if pname == "Sun":
            b = eph["sun"]
        elif pname == "Moon":
            b = eph["moon"]
        else:
            b = eph[f"{pname.lower()} barycenter"]
        ast = earth.at(tt).observe(b).apparent()
        _lat, lg, _d = ast.ecliptic_latlon(epoch="date")
        return lg.degrees

    ts = t.ts
    tp = ts.tt_jd(t.tt + 6.0 / 24.0)
    tm = ts.tt_jd(t.tt - 6.0 / 24.0)
    l0 = lon_g(tm, planet)
    l1 = lon_g(tp, planet)
    dl = (l1 - l0) % 360.0
    if dl > 180:
        dl -= 360
    return bool(dl < 0)


def ramc_degrees(t, longitude_east: float) -> float:
    """Local mean sidereal time in degrees (RAMC). longitude_east: +East."""
    gmst_hours = t.gmst  # Skyfield: Greenwich mean sidereal time, hours
    gmst_deg = gmst_hours * 15.0
    ramc = (gmst_deg + longitude_east) % 360.0
    return ramc


def main() -> None:
    raw = sys.stdin.read()
    if not raw.strip():
        log_err("SKYFIELD_OUTPUT_INVALID: empty stdin")
        sys.exit(1)
    try:
        inp = json.loads(raw)
    except json.JSONDecodeError as e:
        log_err(f"SKYFIELD_OUTPUT_INVALID: {e}")
        sys.exit(1)

    birth_known = bool(inp.get("birthTimeKnown"))
    birth_local = str(inp.get("birthLocalDatetime", ""))
    tz_name = str(inp.get("timezone", "UTC"))
    lat = float(inp["latitude"])
    lon = float(inp["longitude"])
    now_iso = str(inp.get("nowUtcIso", ""))

    try:
        tz = ZoneInfo(tz_name)
    except Exception as e:  # noqa: BLE001
        log_err(f"SKYFIELD_TIMEZONE_FAILED: {e}")
        sys.exit(1)

    try:
        birth_dt = datetime.fromisoformat(birth_local)
        if birth_dt.tzinfo is None:
            birth_dt = birth_dt.replace(tzinfo=tz)
        birth_utc = birth_dt.astimezone(timezone.utc)
    except Exception as e:  # noqa: BLE001
        log_err(f"SKYFIELD_OUTPUT_INVALID: bad birthLocalDatetime: {e}")
        sys.exit(1)

    try:
        now_dt = datetime.fromisoformat(now_iso.replace("Z", "+00:00"))
        if now_dt.tzinfo is None:
            now_dt = now_dt.replace(tzinfo=timezone.utc)
        now_utc = now_dt.astimezone(timezone.utc)
    except Exception as e:  # noqa: BLE001
        log_err(f"SKYFIELD_OUTPUT_INVALID: bad nowUtcIso: {e}")
        sys.exit(1)

    try:
        ts, eph = load_timescale_and_ephemeris()
    except SystemExit:
        raise

    t_birth = skyfield_time(ts, birth_utc)
    t_now = skyfield_time(ts, now_utc)

    # Geocentric ecliptic longitudes for natal (standard natal positions)
    natal_lons: dict[str, float] = {}
    for p in PLANETS:
        natal_lons[p] = ecliptic_longitude_deg(eph, p, t_birth)

    transit_lons: dict[str, float] = {}
    for p in PLANETS:
        transit_lons[p] = ecliptic_longitude_deg(eph, p, t_now)

    asc_lon: float | None = None
    rising_sign: str | None = None
    natal_houses: dict[str, int] = {}
    transit_houses: dict[str, int] = {}

    if birth_known:
        ramc = ramc_degrees(t_birth, lon)
        asc_lon = ascendant_longitude(ramc, lat)
        rising_sign, _ = longitude_to_sign(asc_lon)
        for p in PLANETS:
            natal_houses[p] = whole_sign_house(natal_lons[p], asc_lon)
            transit_houses[p] = whole_sign_house(transit_lons[p], asc_lon)

    natal_placements = []
    for p in PLANETS:
        sign, deg_in = longitude_to_sign(natal_lons[p])
        natal_placements.append(
            {
                "planet": p,
                "longitude": float(round(natal_lons[p], 6)),
                "sign": sign,
                "degreesInSign": float(round(deg_in, 4)),
                "retrograde": retrograde_flag(eph, p, t_birth),
                "house": natal_houses.get(p),
            }
        )

    transit_placements = []
    for p in PLANETS:
        sign, deg_in = longitude_to_sign(transit_lons[p])
        transit_placements.append(
            {
                "planet": p,
                "longitude": float(round(transit_lons[p], 6)),
                "sign": sign,
                "degreesInSign": float(round(deg_in, 4)),
                "retrograde": retrograde_flag(eph, p, t_now),
                "house": transit_houses.get(p),
            }
        )

    candidates: list[dict] = []

    # Transit planet vs natal planet
    for tp in PLANETS:
        for np in PLANETS:
            if tp == np:
                continue
            dist = angle_distance(transit_lons[tp], natal_lons[np])
            # orb relative to exact aspect angle
            best_name, sep = None, 999.0
            for name, angle, max_orb in ASPECTS:
                d = abs(dist - angle)
                if d <= max_orb and d < sep:
                    best_name, sep = name, d
            if best_name is None:
                continue
            th = transit_houses.get(tp) if birth_known else None
            nh = natal_houses.get(np) if birth_known else None
            candidates.append(
                {
                    "transitPlanet": tp,
                    "natalTarget": np,
                    "aspect": best_name,
                    "orb": float(round(sep, 4)),
                    "transitHouse": th,
                    "natalHouse": nh,
                    "applying": None,
                }
            )

    # Aspects to Ascendant (ecliptic longitude of Asc as virtual body)
    if birth_known and asc_lon is not None:
        for tp in PLANETS:
            dist = angle_distance(transit_lons[tp], asc_lon)
            best_name, sep = None, 999.0
            for name, angle, max_orb in ASPECTS:
                d = abs(dist - angle)
                if d <= max_orb and d < sep:
                    best_name, sep = name, d
            if best_name is None:
                continue
            th = transit_houses.get(tp) if birth_known else None
            candidates.append(
                {
                    "transitPlanet": tp,
                    "natalTarget": "Ascendant",
                    "aspect": best_name,
                    "orb": float(round(sep, 4)),
                    "transitHouse": th,
                    "natalHouse": 1,
                    "applying": None,
                }
            )

    if not candidates:
        log_err("SKYFIELD_NO_TRANSITS_FOUND: no major aspects within orbs")
        sys.exit(3)

    out = {
        "version": 1,
        "birthTimeKnown": birth_known,
        "natal": {
            "placements": natal_placements,
            "ascendantLongitude": None if asc_lon is None else float(asc_lon),
            "risingSign": rising_sign,
        },
        "transit": {"placements": transit_placements, "timeUtc": now_utc.isoformat()},
        "candidates": candidates,
    }
    print(json.dumps(out))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # noqa: BLE001
        log_err(f"SKYFIELD_PYTHON_FAILED: {e}")
        sys.exit(1)
