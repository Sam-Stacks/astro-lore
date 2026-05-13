#!/usr/bin/env python3
"""
Ingest the AstroTweets rule-pack workbook into typed TypeScript modules.

Reads:  AstroTweets_Generation_Engine_GenZ.xlsx (repo root)
Writes: src/lib/data/{planetPersonas,signVibes,planetSignCombos,houseZones,
                     aspectDrama,natalTargets,comboOverrides,bannedPhrases,
                     outputSamples}.ts
        src/lib/lore/rulePack.ts (Prompt_Template + OpenAI_Schema text)

Run from the repo root:
    python3 scripts/ingest-workbook.py

This script intentionally uses only the Python stdlib (zipfile + xml.etree),
so it works in any environment without installing openpyxl.
"""

from __future__ import annotations

import json
import os
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from typing import Dict, List, Tuple

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"

WORKBOOK = "AstroTweets_Generation_Engine_GenZ.xlsx"
DATA_DIR = "src/lib/data"
LORE_DIR = "src/lib/lore"


def col_index(ref: str) -> int:
    """A1 -> 0, B1 -> 1, AA1 -> 26."""
    letters = re.match(r"^[A-Z]+", ref).group(0)
    n = 0
    for c in letters:
        n = n * 26 + (ord(c) - ord("A") + 1)
    return n - 1


def cell_text(c) -> str:
    t = c.attrib.get("t", "")
    if t == "inlineStr":
        is_el = c.find(f"{NS}is")
        if is_el is not None:
            return "".join((tt.text or "") for tt in is_el.iter(f"{NS}t"))
    v = c.find(f"{NS}v")
    return v.text if v is not None and v.text is not None else ""


def read_sheet(z: zipfile.ZipFile, path: str) -> List[List[str]]:
    """Return a 2-D list of cell text values, padded to the widest row."""
    root = ET.fromstring(z.read(path))
    rows_out: List[List[str]] = []
    max_cols = 0
    for row in root.findall(f"{NS}sheetData/{NS}row"):
        cells: List[str] = []
        for c in row.findall(f"{NS}c"):
            idx = col_index(c.attrib.get("r", "A1"))
            while len(cells) <= idx:
                cells.append("")
            cells[idx] = cell_text(c)
        rows_out.append(cells)
        max_cols = max(max_cols, len(cells))
    for r in rows_out:
        while len(r) < max_cols:
            r.append("")
    return rows_out


def get_sheet_paths(z: zipfile.ZipFile) -> Dict[str, str]:
    wb = ET.fromstring(z.read("xl/workbook.xml"))
    rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    rel_map = {
        r.attrib["Id"]: r.attrib["Target"]
        for r in rels.findall(
            "{http://schemas.openxmlformats.org/package/2006/relationships}Relationship"
        )
    }
    out: Dict[str, str] = {}
    for s in wb.findall(f"{NS}sheets/{NS}sheet"):
        name = s.attrib["name"]
        rid = s.attrib[
            "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
        ]
        target = rel_map[rid]
        out[name] = ("xl/" + target) if not target.startswith("/") else target.lstrip("/")
    return out


def ts_string(s: str) -> str:
    """Render a TS string literal using JSON encoding (handles quotes, newlines, unicode)."""
    return json.dumps(s, ensure_ascii=False)


def ts_array(items: List[Dict[str, object]], indent: int = 2) -> str:
    pad = " " * indent
    inner_pad = " " * (indent + 2)
    lines = ["["]
    for obj in items:
        kvs = ", ".join(f"{k}: {fmt_value(v)}" for k, v in obj.items())
        lines.append(f"{inner_pad}{{ {kvs} }},")
    lines.append(f"{pad}]")
    return "\n".join(lines)


def fmt_value(v: object) -> str:
    if isinstance(v, str):
        return ts_string(v)
    if isinstance(v, bool):
        return "true" if v else "false"
    if v is None:
        return "null"
    if isinstance(v, (int, float)):
        return str(v)
    return ts_string(str(v))


def header() -> str:
    return (
        "// AUTO-GENERATED from AstroTweets_Generation_Engine_GenZ.xlsx by\n"
        "// scripts/ingest-workbook.py. Do not edit by hand; re-run the script.\n\n"
    )


def write_file(rel_path: str, contents: str) -> None:
    os.makedirs(os.path.dirname(rel_path), exist_ok=True)
    with open(rel_path, "w", encoding="utf-8") as f:
        f.write(contents)
    print(f"  wrote {rel_path}")


# ---------------------------------------------------------------------------


def main() -> int:
    if not os.path.exists(WORKBOOK):
        print(f"ERROR: {WORKBOOK} not found in current directory ({os.getcwd()})")
        return 1

    with zipfile.ZipFile(WORKBOOK) as z:
        sheet_paths = get_sheet_paths(z)
        sheets = {name: read_sheet(z, path) for name, path in sheet_paths.items()}

    print(f"Ingesting {WORKBOOK}: {len(sheets)} sheets")
    for name, rows in sheets.items():
        print(f"  sheet {name}: {len(rows)} rows")

    # --- Planet_Personas ---
    rows = sheets["Planet_Personas"][1:]
    personas = [
        {
            "planet": r[0],
            "genZLabel": r[1],
            "plainMeaning": r[2],
            "voice": r[3],
            "doesInOutputs": r[4],
            "behaviorStarter": r[5],
        }
        for r in rows
        if r and r[0]
    ]
    write_file(
        f"{DATA_DIR}/planetPersonas.ts",
        header()
        + "export type PlanetPersona = {\n"
        + "  planet: string;\n"
        + "  genZLabel: string;\n"
        + "  plainMeaning: string;\n"
        + "  voice: string;\n"
        + "  doesInOutputs: string;\n"
        + "  behaviorStarter: string;\n"
        + "};\n\n"
        + f"export const planetPersonas: readonly PlanetPersona[] = {ts_array(personas)} as const;\n\n"
        + "export const planetPersonaByName: Record<string, PlanetPersona> =\n"
        + "  Object.fromEntries(planetPersonas.map((p) => [p.planet, p]));\n",
    )

    # --- Sign_Vibes ---
    rows = sheets["Sign_Vibes"][1:]
    vibes = [
        {
            "sign": r[0],
            "genZLabel": r[1],
            "plainMeaning": r[2],
            "howItActs": r[3],
            "socialRead": r[4],
            "defaultBeLikeFlavor": r[5],
        }
        for r in rows
        if r and r[0]
    ]
    write_file(
        f"{DATA_DIR}/signVibes.ts",
        header()
        + "export type SignVibe = {\n"
        + "  sign: string;\n"
        + "  genZLabel: string;\n"
        + "  plainMeaning: string;\n"
        + "  howItActs: string;\n"
        + "  socialRead: string;\n"
        + "  defaultBeLikeFlavor: string;\n"
        + "};\n\n"
        + f"export const signVibes: readonly SignVibe[] = {ts_array(vibes)} as const;\n\n"
        + "export const signVibeByName: Record<string, SignVibe> =\n"
        + "  Object.fromEntries(signVibes.map((s) => [s.sign, s]));\n",
    )

    # --- Planet_Sign_Combos ---
    rows = sheets["Planet_Sign_Combos"][1:]
    combos = [
        {
            "key": r[0],
            "planet": r[1],
            "sign": r[2],
            "genZComboPersonality": r[3],
            "plainBehavior": r[4],
            "hookStarter": r[5],
        }
        for r in rows
        if r and r[0]
    ]
    write_file(
        f"{DATA_DIR}/planetSignCombos.ts",
        header()
        + "export type PlanetSignCombo = {\n"
        + "  key: string;\n"
        + "  planet: string;\n"
        + "  sign: string;\n"
        + "  genZComboPersonality: string;\n"
        + "  plainBehavior: string;\n"
        + "  hookStarter: string;\n"
        + "};\n\n"
        + f"export const planetSignCombos: readonly PlanetSignCombo[] = {ts_array(combos)} as const;\n\n"
        + "export const planetSignComboByKey: Record<string, PlanetSignCombo> =\n"
        + "  Object.fromEntries(planetSignCombos.map((c) => [c.key, c]));\n",
    )

    # --- House_Zones ---
    rows = sheets["House_Zones"][1:]
    houses = [
        {
            "house": int(r[0]) if r[0].strip().isdigit() else r[0],
            "genZLabel": r[1],
            "plainMeaning": r[2],
            "whereItShowsUp": r[3],
            "exampleBehavior": r[4],
        }
        for r in rows
        if r and r[0]
    ]
    write_file(
        f"{DATA_DIR}/houseZones.ts",
        header()
        + "export type HouseZone = {\n"
        + "  house: number;\n"
        + "  genZLabel: string;\n"
        + "  plainMeaning: string;\n"
        + "  whereItShowsUp: string;\n"
        + "  exampleBehavior: string;\n"
        + "};\n\n"
        + f"export const houseZones: readonly HouseZone[] = {ts_array(houses)} as const;\n\n"
        + "export const houseZoneByNumber: Record<number, HouseZone> =\n"
        + "  Object.fromEntries(houseZones.map((h) => [h.house, h]));\n",
    )

    # --- Aspect_Drama ---
    rows = sheets["Aspect_Drama"][1:]
    aspects = [
        {
            "aspect": r[0],
            "genZLabel": r[1],
            "plainMeaning": r[2],
            "dramaType": r[3],
            "behaviorCue": r[4],
        }
        for r in rows
        if r and r[0]
    ]
    write_file(
        f"{DATA_DIR}/aspectDrama.ts",
        header()
        + 'export type AspectName = "conjunction" | "square" | "opposition" | "trine" | "sextile";\n\n'
        + "export type AspectDrama = {\n"
        + "  aspect: AspectName;\n"
        + "  genZLabel: string;\n"
        + "  plainMeaning: string;\n"
        + "  dramaType: string;\n"
        + "  behaviorCue: string;\n"
        + "};\n\n"
        + f"export const aspectDrama: readonly AspectDrama[] = {ts_array(aspects)} as const;\n\n"
        + "export const aspectDramaByName: Record<string, AspectDrama> =\n"
        + "  Object.fromEntries(aspectDrama.map((a) => [a.aspect, a]));\n",
    )

    # --- Natal_Targets ---
    rows = sheets["Natal_Targets"][1:]
    targets = [
        {
            "target": r[0],
            "partOfUserHit": r[1],
            "genZTranslation": r[2],
        }
        for r in rows
        if r and r[0]
    ]
    write_file(
        f"{DATA_DIR}/natalTargets.ts",
        header()
        + "export type NatalTargetEntry = {\n"
        + "  target: string;\n"
        + "  partOfUserHit: string;\n"
        + "  genZTranslation: string;\n"
        + "};\n\n"
        + f"export const natalTargets: readonly NatalTargetEntry[] = {ts_array(targets)} as const;\n\n"
        + "export const natalTargetByName: Record<string, NatalTargetEntry> =\n"
        + "  Object.fromEntries(natalTargets.map((t) => [t.target, t]));\n",
    )

    # --- Combo_Overrides ---
    rows = sheets["Combo_Overrides"][1:]
    overrides = [
        {
            "planet": r[0],
            "sign": r[1],
            "archetype": r[2],
            "beLikeStarter": r[3],
            "behaviorBank": r[4],
            "underneathTruth": r[5],
        }
        for r in rows
        if r and r[0] and r[1]
    ]
    write_file(
        f"{DATA_DIR}/comboOverrides.ts",
        header()
        + "export type ComboOverride = {\n"
        + "  planet: string;\n"
        + "  sign: string;\n"
        + "  archetype: string;\n"
        + "  beLikeStarter: string;\n"
        + "  behaviorBank: string;\n"
        + "  underneathTruth: string;\n"
        + "};\n\n"
        + f"export const comboOverrides: readonly ComboOverride[] = {ts_array(overrides)} as const;\n\n"
        + "export const comboOverrideByKey: Record<string, ComboOverride> =\n"
        + "  Object.fromEntries(comboOverrides.map((c) => [`${c.planet}|${c.sign}`, c]));\n",
    )

    # --- Banned_Phrases ---
    rows = sheets["Banned_Phrases"][1:]
    banned = [
        {
            "phrase": r[0],
            "whyBasic": r[1],
            "replacementDirection": r[2],
        }
        for r in rows
        if r and r[0]
    ]
    write_file(
        f"{DATA_DIR}/bannedPhrases.ts",
        header()
        + "export type BannedPhrase = {\n"
        + "  phrase: string;\n"
        + "  whyBasic: string;\n"
        + "  replacementDirection: string;\n"
        + "};\n\n"
        + f"export const bannedPhrases: readonly BannedPhrase[] = {ts_array(banned)} as const;\n\n"
        + "export const bannedPhraseStrings: readonly string[] =\n"
        + "  bannedPhrases.map((b) => b.phrase);\n",
    )

    # --- Output_Samples ---
    rows = sheets["Output_Samples"][1:]
    samples = [
        {
            "type": r[0],
            "astroInput": r[1],
            "basic": r[2],
            "astroTweetsVersion": r[3],
        }
        for r in rows
        if r and r[0]
    ]
    write_file(
        f"{DATA_DIR}/outputSamples.ts",
        header()
        + "export type OutputSample = {\n"
        + "  type: string;\n"
        + "  astroInput: string;\n"
        + "  basic: string;\n"
        + "  astroTweetsVersion: string;\n"
        + "};\n\n"
        + f"export const outputSamples: readonly OutputSample[] = {ts_array(samples)} as const;\n",
    )

    # --- rulePack.ts (Prompt_Template + OpenAI_Schema) ---
    prompt_rows = sheets["Prompt_Template"][1:]
    prompt_blocks = {r[0]: r[1] for r in prompt_rows if r and r[0]}
    schema_rows = sheets["OpenAI_Schema"][1:]
    schema_doc = [
        {"field": r[0], "plainMeaning": r[1], "example": r[2]}
        for r in schema_rows
        if r and r[0]
    ]
    write_file(
        f"{LORE_DIR}/rulePack.ts",
        header()
        + "// Prompt_Template + OpenAI_Schema captured from the workbook.\n"
        + "// These strings inform the system prompt assembled in buildPromptContext.ts.\n\n"
        + "export const promptTemplate = {\n"
        + f"  system: {ts_string(prompt_blocks.get('System', ''))},\n"
        + f"  style: {ts_string(prompt_blocks.get('Style', ''))},\n"
        + f"  hardNo: {ts_string(prompt_blocks.get('Hard no', ''))},\n"
        + f"  formula: {ts_string(prompt_blocks.get('Formula', ''))},\n"
        + f"  returns: {ts_string(prompt_blocks.get('Return', ''))},\n"
        + f"  qualityBar: {ts_string(prompt_blocks.get('Quality bar', ''))},\n"
        + "} as const;\n\n"
        + "export type AstroTweetSchemaDoc = {\n"
        + "  field: string;\n"
        + "  plainMeaning: string;\n"
        + "  example: string;\n"
        + "};\n\n"
        + f"export const astroTweetSchemaDoc: readonly AstroTweetSchemaDoc[] = {ts_array(schema_doc)} as const;\n",
    )

    print("\nDone.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
