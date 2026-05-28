#!/usr/bin/env python3
"""
Skyfield natal + transit calculator for Astro Lore.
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
import os
import sys
import time
from datetime import datetime, timedelta, timezone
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

TRANSIT_PLANET_WEIGHT = {
    "Pluto": 30,
    "Neptune": 28,
    "Uranus": 26,
    "Saturn": 24,
    "Jupiter": 22,
    "Mars": 16,
    "Venus": 14,
    "Mercury": 12,
    "Sun": 12,
    "Moon": 6,
}

ASPECT_WEIGHT = {
    "conjunction": 24,
    "opposition": 22,
    "square": 20,
    "trine": 14,
    "sextile": 10,
}

PERSONAL_TARGET_BONUS = {
    "Sun": 10,
    "Moon": 10,
    "Ascendant": 10,
    "Venus": 8,
    "Mars": 8,
    "Mercury": 6,
}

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

OBLIQUITY_DEG = 23.4392911  # Mean obliquity, close enough for Whole Sign rising calibration.
CURRENT_TIMINGS: dict[str, float] = {}


def log_err(msg: str) -> None:
    print(msg, file=sys.stderr)


def now_ms() -> float:
    return time.perf_counter() * 1000.0


def elapsed_ms(started_at: float) -> float:
    return max(0.0, now_ms() - started_at)


def rounded_ms(value: float) -> float:
    return float(round(value, 3))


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


ASPECT_BY_NAME = {a[0]: (a[1], a[2]) for a in ASPECTS}


def separation_from_exact(transit_lon: float, natal_lon: float, aspect_name: str) -> float:
    angle, _max_orb = ASPECT_BY_NAME[aspect_name]
    dist = angle_distance(transit_lon, natal_lon)
    return abs(dist - angle)


def in_aspect_orb(transit_lon: float, natal_lon: float, aspect_name: str) -> bool:
    _angle, max_orb = ASPECT_BY_NAME[aspect_name]
    return separation_from_exact(transit_lon, natal_lon, aspect_name) <= max_orb


def scan_horizon_days(transit_planet: str) -> tuple[int, int]:
    """(days_back, days_forward) from now for orb-window search."""
    if transit_planet in ("Neptune", "Pluto", "Uranus"):
        return 14 * 365, 16 * 365
    if transit_planet in ("Jupiter", "Saturn"):
        return 9 * 365, 11 * 365
    return 4 * 365, 5 * 365


def peak_orb_used_for_display(transit_planet: str, aspect_name: str) -> float:
    """Tight orb for peak-intensity framing (facts). Broad chapter still uses orbUsed."""
    _angle, max_orb = ASPECT_BY_NAME[aspect_name]
    major = aspect_name in ("conjunction", "opposition", "square")
    if not major:
        return float(round(min(2.0, max(0.4, max_orb * 0.35)), 3))
    if transit_planet in ("Neptune", "Pluto", "Uranus"):
        return 1.0
    if transit_planet in ("Jupiter", "Saturn"):
        return 1.5
    if transit_planet in ("Mars", "Venus", "Mercury"):
        return 0.75
    if transit_planet == "Moon":
        return 0.5
    return 1.0


def peak_window_half_width_days(transit_planet: str) -> int:
    """Half-width of peak window around each exact (full width ≈ 2x days)."""
    if transit_planet in ("Neptune", "Pluto", "Uranus"):
        return 25
    if transit_planet in ("Jupiter", "Saturn"):
        return 10
    if transit_planet in ("Mars", "Venus", "Mercury", "Sun"):
        return 5
    if transit_planet == "Moon":
        return 2
    return 5


def timing_sample_step_days(transit_planet: str) -> int:
    """Coarse scan stride; exact dates are refined around coarse minima."""
    if transit_planet in ("Neptune", "Pluto", "Uranus"):
        return 14
    if transit_planet in ("Jupiter", "Saturn"):
        return 7
    return 1


def compute_transit_timing(
    eph,
    ts,
    transit_planet: str,
    natal_lon: float,
    aspect_name: str,
    now_utc: datetime,
    metrics: dict[str, float] | None = None,
) -> dict | None:
    """Return timing dict or None if now is not inside the aspect orb at now_utc."""
    if aspect_name not in ASPECT_BY_NAME:
        return None
    angle, max_orb = ASPECT_BY_NAME[aspect_name]

    def lon_at(dt: datetime, sample_kind: str = "refined") -> float:
        if metrics is not None:
            metrics["timingAttachSampleCount"] = metrics.get("timingAttachSampleCount", 0.0) + 1.0
            if sample_kind == "coarse":
                key = "timingAttachCoarseSampleCount"
            else:
                key = "timingAttachRefinedSampleCount"
            metrics[key] = metrics.get(key, 0.0) + 1.0
        t_sf = skyfield_time(ts, dt.astimezone(timezone.utc))
        return ecliptic_longitude_deg(eph, transit_planet, t_sf)

    def separation_at(dt: datetime, sample_kind: str = "refined") -> float:
        return separation_from_exact(lon_at(dt, sample_kind), natal_lon, aspect_name)

    def in_orb_at(dt: datetime, sample_kind: str = "refined") -> bool:
        return separation_at(dt, sample_kind) <= max_orb

    def iso_z(dt: datetime) -> str:
        return dt.astimezone(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")

    sep_now = separation_at(now_utc)
    if sep_now > max_orb + 0.05:
        return None

    back, fwd = scan_horizon_days(transit_planet)
    scan_lo = now_utc - timedelta(days=back)
    scan_hi = now_utc + timedelta(days=fwd)
    coarse_step = max(1, timing_sample_step_days(transit_planet))
    coarse_delta = timedelta(days=coarse_step)

    def refine_active_from(out_dt: datetime, in_dt: datetime) -> datetime:
        t_refine = out_dt + timedelta(days=1)
        while t_refine <= in_dt:
            if in_orb_at(t_refine):
                return min(t_refine, now_utc)
            t_refine += timedelta(days=1)
        return min(in_dt, now_utc)

    def refine_active_to(in_dt: datetime, out_dt: datetime) -> datetime:
        last_in = in_dt
        t_refine = in_dt + timedelta(days=1)
        while t_refine <= out_dt:
            if not in_orb_at(t_refine):
                return last_in
            last_in = t_refine
            t_refine += timedelta(days=1)
        return last_in

    t = now_utc
    active_from = scan_lo
    while t >= scan_lo:
        next_t = max(scan_lo, t - coarse_delta)
        if not in_orb_at(next_t, "coarse"):
            active_from = refine_active_from(next_t, t)
            break
        if next_t == scan_lo:
            active_from = scan_lo
            break
        t = next_t

    t = now_utc
    active_to: datetime | None = None
    hit_scan_end_in_orb = False
    while t <= scan_hi:
        next_t = min(scan_hi, t + coarse_delta)
        if not in_orb_at(next_t, "coarse"):
            active_to = refine_active_to(t, next_t)
            break
        if next_t == scan_hi:
            hit_scan_end_in_orb = True
            active_to = None
            break
        t = next_t

    exact_hit_dates: list[str] = []
    lo = active_from
    hi = active_to if active_to is not None else min(now_utc + timedelta(days=365 * 2), scan_hi)
    if hi < lo:
        hi = lo

    # Coarse local minima first, then daily refinement only around likely exact-hit windows.
    coarse_points: list[tuple[datetime, float]] = []
    cur_d = lo
    while cur_d <= hi:
        coarse_points.append((cur_d, separation_at(cur_d, "coarse")))
        cur_d += coarse_delta
    if not coarse_points or coarse_points[-1][0] < hi:
        coarse_points.append((hi, separation_at(hi, "coarse")))

    for i, (candidate_dt, candidate_sep) in enumerate(coarse_points):
        prev_sep = coarse_points[i - 1][1] if i > 0 else float("inf")
        next_sep = coarse_points[i + 1][1] if i < len(coarse_points) - 1 else float("inf")
        if candidate_sep > prev_sep or candidate_sep > next_sep:
            continue

        refine_lo = max(lo, candidate_dt - coarse_delta)
        refine_hi = min(hi, candidate_dt + coarse_delta)
        best_dt = refine_lo
        best_sep = float("inf")
        t_refine = refine_lo
        while t_refine <= refine_hi:
            sep = separation_at(t_refine)
            if sep < best_sep:
                best_dt = t_refine
                best_sep = sep
            t_refine += timedelta(days=1)

        if best_sep < 0.35:
            iso = iso_z(best_dt)
            if not exact_hit_dates or exact_hit_dates[-1][:10] != iso[:10]:
                exact_hit_dates.append(iso)

    peak_half = peak_window_half_width_days(transit_planet)
    peak_windows: list[dict] = []
    for iso in exact_hit_dates:
        try:
            dt = datetime.fromisoformat(iso.replace("Z", "+00:00"))
        except ValueError:
            continue
        pw_lo = max(lo, dt - timedelta(days=peak_half))
        cap_hi = hi if active_to is not None else scan_hi
        pw_hi = min(cap_hi, dt + timedelta(days=peak_half))
        peak_windows.append(
            {
                "start": iso_z(pw_lo),
                "end": iso_z(pw_hi),
                "label": "peak window (near exact)",
            }
        )

    peak_orb_display = peak_orb_used_for_display(transit_planet, aspect_name)
    is_long_wave = transit_planet in ("Uranus", "Neptune", "Pluto") or (
        transit_planet in ("Jupiter", "Saturn")
        and active_to is not None
        and (active_to - active_from).days > 120
    )

    partial = (
        active_from <= scan_lo + timedelta(days=2)
        or active_to is None
        or hit_scan_end_in_orb
        or (active_to is not None and active_to >= scan_hi - timedelta(days=2))
    )

    return {
        "orbUsed": float(max_orb),
        "peakOrbUsed": float(peak_orb_display),
        "aspectAngle": float(angle),
        "activeFrom": iso_z(active_from),
        "activeTo": None if active_to is None else iso_z(active_to),
        "exactHitDates": exact_hit_dates[:24],
        "peakWindows": peak_windows[:24] if peak_windows else None,
        "isLongWave": bool(is_long_wave),
        "timingConfidence": "partial" if partial else "computed",
    }


def attach_timing_to_candidates(
    eph,
    ts,
    candidates: list[dict],
    natal_lons: dict[str, float],
    asc_lon: float | None,
    now_utc: datetime,
    metrics: dict[str, float] | None = None,
) -> None:
    """Mutates candidates in place with a shared timing object per (transit,natal,aspect)."""
    best: dict[tuple[str, str, str], tuple[float, dict]] = {}
    for c in candidates:
        k = (c["transitPlanet"], str(c["natalTarget"]), str(c["aspect"]))
        o = float(c.get("orb", 99))
        if k not in best or o < best[k][0]:
            best[k] = (o, c)

    limit = timing_attach_limit()
    top = sorted(best.items(), key=lambda kv: (-timing_priority_score(kv[1][1]), kv[1][0]))[:limit]
    if metrics is not None:
        metrics["timingAttachUniqueCandidateCount"] = float(len(best))
        metrics["timingAttachCandidateCount"] = float(len(top))
        metrics["timingAttachSkippedCount"] = float(max(0, len(best) - len(top)))
        metrics["timingAttachLimit"] = float(limit)
    timing_map: dict[tuple[str, str, str], dict] = {}
    for k, (_o, c) in top:
        if k in timing_map:
            continue
        nt = str(c["natalTarget"])
        if nt == "Ascendant":
            if asc_lon is None:
                continue
            nlon = asc_lon
        else:
            nlon = natal_lons.get(nt)
            if nlon is None:
                continue
        tim = compute_transit_timing(eph, ts, c["transitPlanet"], nlon, str(c["aspect"]), now_utc, metrics)
        if tim:
            timing_map[k] = tim

    for c in candidates:
        key = (c["transitPlanet"], str(c["natalTarget"]), str(c["aspect"]))
        if key in timing_map:
            c["timing"] = timing_map[key]


def timing_attach_limit() -> int:
    try:
        raw = int(str(os.environ.get("SKYFIELD_TIMING_LIMIT", "5")).strip())
    except ValueError:
        raw = 5
    return max(1, min(22, raw))


def timing_priority_score(c: dict) -> float:
    transit_planet = str(c.get("transitPlanet", ""))
    aspect = str(c.get("aspect", ""))
    natal_target = str(c.get("natalTarget", ""))
    total = float(TRANSIT_PLANET_WEIGHT.get(transit_planet, 8))
    total += float(ASPECT_WEIGHT.get(aspect, 0))
    total += float(PERSONAL_TARGET_BONUS.get(natal_target, 0))

    try:
        orb = max(0.0, min(6.0, float(c.get("orb", 6.0))))
    except (TypeError, ValueError):
        orb = 6.0
    total += round(((6.0 - orb) / 6.0) * 12.0)

    if c.get("applying") is True:
        total += 4
    if isinstance(c.get("transitHouse"), int):
        total += 2
    if isinstance(c.get("natalHouse"), int):
        total += 2
    return total


def whole_sign_house(planet_lon: float, asc_lon: float) -> int:
    """Whole sign: house 1 = Ascendant's sign; each subsequent sign is next house."""
    p_idx = int(planet_lon % 360.0 // 30) % 12
    a_idx = int(asc_lon % 360.0 // 30) % 12
    return (p_idx - a_idx) % 12 + 1


def ascendant_longitude_from_ramc(
    ramc_deg: float,
    lat_deg: float,
    eps_deg: float = OBLIQUITY_DEG,
) -> float:
    """Tropical ecliptic longitude of the Ascendant from RAMC and latitude."""
    for label, value in (("ramc", ramc_deg), ("latitude", lat_deg), ("obliquity", eps_deg)):
        if not math.isfinite(float(value)):
            raise ValueError(f"{label} is not finite")
    if lat_deg <= -90.0 or lat_deg >= 90.0:
        raise ValueError("latitude must be between -90 and 90 degrees")

    ramc = math.radians(ramc_deg % 360.0)
    lat = math.radians(lat_deg)
    eps = math.radians(eps_deg)
    y = math.cos(ramc)
    x = -(math.sin(ramc) * math.cos(eps) + math.tan(lat) * math.sin(eps))
    return math.degrees(math.atan2(y, x)) % 360.0


def load_timescale_and_ephemeris():
    import os

    timings = CURRENT_TIMINGS
    import_started = now_ms()
    from skyfield.api import Loader, load
    timings["skyfieldImportMs"] = rounded_ms(elapsed_ms(import_started))

    root = os.environ.get("SKYFIELD_EPHEMERIS_DIR", "").strip()
    try:
        timescale_started = now_ms()
        if root:
            loader = Loader(root)
            ts = loader.timescale()
            timings["timescaleLoadMs"] = rounded_ms(elapsed_ms(timescale_started))
            ephemeris_started = now_ms()
            eph = loader("de421.bsp")
            timings["ephemerisLoadMs"] = rounded_ms(elapsed_ms(ephemeris_started))
            return ts, eph
        ts = load.timescale()
        timings["timescaleLoadMs"] = rounded_ms(elapsed_ms(timescale_started))
        ephemeris_started = now_ms()
        eph = load("de421.bsp")
        timings["ephemerisLoadMs"] = rounded_ms(elapsed_ms(ephemeris_started))
        return ts, eph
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


def internal_house_reference(t_birth, lat: float, lon: float) -> dict:
    """Return tropical Ascendant data from internal math for house/rising assignments."""
    try:
        if not math.isfinite(lat) or not math.isfinite(lon):
            raise ValueError("latitude/longitude must be finite")
        if lat <= -90.0 or lat >= 90.0:
            raise ValueError("latitude must be between -90 and 90 degrees")
        gmst_hours = float(t_birth.gmst)
        if not math.isfinite(gmst_hours):
            raise ValueError("GMST is not finite")
        ramc = (gmst_hours * 15.0 + lon) % 360.0
        asc_lon = ascendant_longitude_from_ramc(ramc, lat)
        rising_sign, rising_deg = longitude_to_sign(asc_lon)
        return {
            "ascendantLongitude": asc_lon,
            "risingSign": rising_sign,
            "risingDegreesInSign": rising_deg,
        }
    except Exception as e:  # noqa: BLE001
        log_err(f"INTERNAL_HOUSES_FAILED: {e}")
        sys.exit(4)


def main() -> None:
    global CURRENT_TIMINGS
    total_started = now_ms()
    timings: dict[str, float] = {}
    CURRENT_TIMINGS = timings
    parse_started = now_ms()
    raw = sys.stdin.read()
    if not raw.strip():
        log_err("SKYFIELD_OUTPUT_INVALID: empty stdin")
        sys.exit(1)
    try:
        inp = json.loads(raw)
    except json.JSONDecodeError as e:
        log_err(f"SKYFIELD_OUTPUT_INVALID: {e}")
        sys.exit(1)
    timings["parseInputMs"] = rounded_ms(elapsed_ms(parse_started))

    birth_known = bool(inp.get("birthTimeKnown"))
    birth_local = str(inp.get("birthLocalDatetime", ""))
    tz_name = str(inp.get("timezone", "UTC"))
    lat = float(inp["latitude"])
    lon = float(inp["longitude"])
    now_iso = str(inp.get("nowUtcIso", ""))

    timezone_started = now_ms()
    try:
        tz = ZoneInfo(tz_name)
    except Exception as e:  # noqa: BLE001
        log_err(f"SKYFIELD_TIMEZONE_FAILED: {e}")
        sys.exit(1)
    timings["timezoneMs"] = rounded_ms(elapsed_ms(timezone_started))

    time_parse_started = now_ms()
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
    timings["timeConversionMs"] = rounded_ms(elapsed_ms(time_parse_started))

    # Geocentric ecliptic longitudes for natal (standard natal positions)
    natal_lons: dict[str, float] = {}
    natal_longitude_started = now_ms()
    for p in PLANETS:
        natal_lons[p] = ecliptic_longitude_deg(eph, p, t_birth)
    timings["natalLongitudeMs"] = rounded_ms(elapsed_ms(natal_longitude_started))

    transit_lons: dict[str, float] = {}
    transit_longitude_started = now_ms()
    for p in PLANETS:
        transit_lons[p] = ecliptic_longitude_deg(eph, p, t_now)
    timings["transitLongitudeMs"] = rounded_ms(elapsed_ms(transit_longitude_started))

    asc_lon: float | None = None
    rising_sign: str | None = None
    natal_houses: dict[str, int] = {}
    transit_houses: dict[str, int] = {}
    internal_house_info: dict | None = None

    house_started = now_ms()
    if birth_known:
        internal_house_info = internal_house_reference(t_birth, lat, lon)
        asc_lon = float(internal_house_info["ascendantLongitude"])
        rising_sign = str(internal_house_info["risingSign"])
        for p in PLANETS:
            natal_houses[p] = whole_sign_house(natal_lons[p], asc_lon)
            transit_houses[p] = whole_sign_house(transit_lons[p], asc_lon)
    timings["houseCalcMs"] = rounded_ms(elapsed_ms(house_started))

    natal_placements = []
    natal_placement_started = now_ms()
    retrograde_ms = 0.0
    for p in PLANETS:
        sign, deg_in = longitude_to_sign(natal_lons[p])
        retro_started = now_ms()
        retrograde = retrograde_flag(eph, p, t_birth)
        retrograde_ms += elapsed_ms(retro_started)
        natal_placements.append(
            {
                "planet": p,
                "longitude": float(round(natal_lons[p], 6)),
                "sign": sign,
                "degreesInSign": float(round(deg_in, 4)),
                "retrograde": retrograde,
                "house": natal_houses.get(p),
            }
        )
    timings["natalPlacementMs"] = rounded_ms(elapsed_ms(natal_placement_started))

    transit_placements = []
    transit_placement_started = now_ms()
    for p in PLANETS:
        sign, deg_in = longitude_to_sign(transit_lons[p])
        retro_started = now_ms()
        retrograde = retrograde_flag(eph, p, t_now)
        retrograde_ms += elapsed_ms(retro_started)
        transit_placements.append(
            {
                "planet": p,
                "longitude": float(round(transit_lons[p], 6)),
                "sign": sign,
                "degreesInSign": float(round(deg_in, 4)),
                "retrograde": retrograde,
                "house": transit_houses.get(p),
            }
        )
    timings["transitPlacementMs"] = rounded_ms(elapsed_ms(transit_placement_started))
    timings["retrogradeMs"] = rounded_ms(retrograde_ms)

    candidates: list[dict] = []

    # Transit planet vs natal planet
    candidate_scan_started = now_ms()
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
    timings["candidateScanMs"] = rounded_ms(elapsed_ms(candidate_scan_started))

    try:
        timing_attach_started = now_ms()
        attach_timing_to_candidates(eph, ts, candidates, natal_lons, asc_lon, now_utc, timings)
        timings["timingAttachMs"] = rounded_ms(elapsed_ms(timing_attach_started))
    except Exception as te:  # noqa: BLE001
        timings["timingAttachMs"] = rounded_ms(elapsed_ms(timing_attach_started))
        log_err(f"SKYFIELD_TIMING_SKIPPED: {te}")

    if not candidates:
        log_err("SKYFIELD_NO_TRANSITS_FOUND: no major aspects within orbs")
        sys.exit(3)

    output_build_started = now_ms()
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
        "diagnostics": {
            "housesProvider": "internal" if birth_known else None,
            "internalAscendantSign": internal_house_info.get("risingSign") if internal_house_info else None,
            "internalAscendantDegreesInSign": (
                None
                if not internal_house_info
                else float(round(float(internal_house_info["risingDegreesInSign"]), 4))
            ),
            "skyfieldMoonSign": longitude_to_sign(natal_lons["Moon"])[0],
            "timings": timings,
        },
    }
    timings["outputBuildMs"] = rounded_ms(elapsed_ms(output_build_started))
    timings["pythonInnerMs"] = rounded_ms(elapsed_ms(total_started))
    out["diagnostics"]["timings"] = dict(timings)
    json_started = now_ms()
    rendered = json.dumps(out)
    timings["jsonDumpMs"] = rounded_ms(elapsed_ms(json_started))
    timings["pythonInnerMs"] = rounded_ms(elapsed_ms(total_started))
    out["diagnostics"]["timings"] = timings
    print(json.dumps(out))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # noqa: BLE001
        log_err(f"SKYFIELD_PYTHON_FAILED: {e}")
        sys.exit(1)
