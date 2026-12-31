#!/usr/bin/env python3
"""Regenerate content/data/*.json from the community Google Sheet that mirrors
the Stolen Realm game database.

Python 3 standard library only. Run from anywhere:
    python tools/build_data.py
Exits nonzero on any network or parse failure.
"""

import csv
import io
import json
import os
import re
import sys
import urllib.request

SHEET_ID = "1CErW_EABpmmNKaHyZxHPyqMMZXti15oZa-7-D1xsONI"

URL_PATTERN = (
    "https://docs.google.com/spreadsheets/d/{sheet}/export?format=csv&gid={gid}"
)

# gid per source tab (values are numeric but treated as strings in the URL)
GIDS = {
    "items": 0,
    "item_mods": 1725848613,
    "fortunes": 1603674810,
    "skills": 1745227324,
    "character_attributes": 989097073,
}

# Output directory lives one level up from this script: <repo>/content/data
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.normpath(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir, "content", "data")
)


def fetch_csv(gid):
    """Download one sheet tab as CSV and return it as text."""
    url = URL_PATTERN.format(sheet=SHEET_ID, gid=gid)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        raw = resp.read()
    return raw.decode("utf-8-sig")  # tolerate a UTF-8 BOM if Google adds one


def read_rows(text):
    """Parse CSV text into a list of dicts keyed by the header row.

    csv.reader is required because fields contain quoted commas.
    """
    reader = csv.reader(io.StringIO(text, newline=""))
    rows = [r for r in reader if any(c.strip() for c in r)]
    if not rows:
        raise ValueError("empty CSV")
    header = [h.strip() for h in rows[0]]
    out = []
    for row in rows[1:]:
        record = {}
        for i, name in enumerate(header):
            record[name] = row[i].strip() if i < len(row) else ""
        out.append(record)
    return out


def num(value):
    """Coerce a CSV string to int (if integral) or float; empty/invalid -> None."""
    if value is None:
        return None
    value = value.strip()
    if not value:
        return None
    try:
        return int(value)
    except ValueError:
        pass
    try:
        f = float(value)
    except ValueError:
        return None
    return int(f) if f.is_integer() else f


def stat(value):
    """Numeric stat field: empty / unparseable -> 0."""
    return num(value) or 0


def build_items(rows):
    # Key order matches the committed items.json to keep diffs stable.
    return [
        {
            "Guid": r["Guid"],
            "ItemName": r["ItemName"],
            "ItemType": int(num(r["ItemType"]) or 0),
            "Rarity": int(num(r["Rarity"]) or 0),
            "ArmorRatio": stat(r["ArmorRatio"]),
            "ArmorRatioShield": stat(r["ArmorRatioShield"]),
            "Dexterity": stat(r["Dexterity"]),
            "Intelligence": stat(r["Intelligence"]),
            "Might": stat(r["Might"]),
            "Reflex": stat(r["Reflex"]),
            "Vitality": stat(r["Vitality"]),
            "MagicArmorRatio": stat(r["MagicArmorRatio"]),
            "MagicArmorRatioShield": stat(r["MagicArmorRatioShield"]),
            "GrantedSkills": r["GrantedSkills"],
            "OptionalDescription": r["OptionalDescription"],
            "ScaledStats": r["ScaledStats"],
        }
        for r in rows
    ]


def build_item_mods(rows):
    return [
        {
            "Guid": r["Guid"],
            "Name": r["Name"],
            "Description": r["Description"],
            "ItemModType": int(num(r["ItemModType"]) or 0),
            "Rarity": int(num(r["Rarity"]) or 0),
            "SuffixPretext": r["SuffixPretext"],
        }
        for r in rows
    ]


def build_fortunes(rows):
    # Sheet has extra columns (objectname, ActionStatusInfoIndex, ExpireType);
    # only these four are kept.
    return [
        {
            "Guid": r["Guid"],
            "Name": r["Name"],
            "Description": r["Description"],
            "Rarity": int(num(r["Rarity"]) or 0),
        }
        for r in rows
    ]


def build_skills(rows):
    return [
        {
            "Guid": r["Guid"],
            "Name": r["Name"],
            "SkillName": r["SkillName"],
            "DamageType": r["DamageType"],
        }
        for r in rows
    ]


def build_character_attributes(rows):
    # Extra sheet columns (MaxValue, MinValue, DisplayName, ...) are dropped.
    return [{"Guid": r["Guid"], "Name": r["Name"]} for r in rows]


BUILDERS = {
    "items": build_items,
    "item_mods": build_item_mods,
    "fortunes": build_fortunes,
    "skills": build_skills,
    "character_attributes": build_character_attributes,
}


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    summary = []
    collected = {}
    for name, builder in BUILDERS.items():
        text = fetch_csv(GIDS[name])
        rows = read_rows(text)
        records = builder(rows)
        collected[name] = records
        out_path = os.path.join(OUT_DIR, name + ".json")
        with open(out_path, "w", encoding="utf-8", newline="") as f:
            # Compact, no trailing newline (matches committed files).
            json.dump(records, f, separators=(",", ":"), ensure_ascii=False)
        summary.append((out_path, len(records)))

    # Single JS bundle so index.html also works when opened via file://
    # (fetch() of local JSON is blocked by the browser there).
    js_path = os.path.join(OUT_DIR, "database.gen.js")
    payload = {
        "ITEMS": collected["items"],
        "ITEMS_MODS": collected["item_mods"],
        "FORTUNES": collected["fortunes"],
        "SKILLS": collected["skills"],
        "CHARACTER_ATTRIBUTES": collected["character_attributes"],
    }
    with open(js_path, "w", encoding="utf-8", newline="") as f:
        f.write("// Generated by tools/build_data.py — bundled game databases "
                "(works when index.html is opened via file://). Do not edit by hand.\n")
        f.write("window.SRSE_DB = ")
        json.dump(payload, f, separators=(",", ":"), ensure_ascii=False)
        f.write(";\n")
    summary.append((js_path, sum(len(v) for v in payload.values())))

    # Fortune GUID -> icon path bundle (paths derived the same way as
    # tools/extract_icons.py names the extracted PNGs).
    with open(os.path.join(HERE, "fortune_icons.json"), encoding="utf-8") as fh:
        fortune_icons = json.load(fh)
    icon_map = {
        guid: "content/fortunes/f_" + re.sub(r"[^A-Za-z0-9]+", "_", sprite).strip("_") + ".png"
        for guid, sprite in fortune_icons.items()
    }
    icons_js = os.path.join(OUT_DIR, "fortune_icons.js")
    with open(icons_js, "w", encoding="utf-8", newline="") as f:
        f.write("// Generated by tools/build_data.py from tools/fortune_icons.json. Do not edit by hand.\n")
        f.write("window.SRSE_FORTUNE_ICONS = ")
        json.dump(icon_map, f, separators=(",", ":"), ensure_ascii=False)
        f.write(";\n")
    summary.append((icons_js, len(icon_map)))

    width = max(len(p) for p, _ in summary)
    print("\n{:<{w}}  {}".format("file", "records", w=width))
    for path, count in summary:
        print("{:<{w}}  {}".format(path, count, w=width))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # network / parse / write failure
        print("ERROR: {}".format(exc), file=sys.stderr)
        sys.exit(1)
