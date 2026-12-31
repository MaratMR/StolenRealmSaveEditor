"""Apply a live runtime dump (see tools/repl_dump_snippets.md) to content/data.

Diffs the dumped tables against the bundled JSONs and reports changes;
--apply updates the JSONs, tools/fortune_icons.json and rebuilds both JS
bundles. Run from the repo root.

Dump folder: %USERPROFILE%\\Documents\\SRERuntimeDump (override with SRE_DUMP_DIR)
after running the REPL snippets: fortunes.tsv, skills.tsv, items.tsv,
attrs.tsv, items_refl.tsv, mods_refl.tsv.
"""
import json, os, re, sys

DB = "content/data"
DUMP = os.environ.get("SRE_DUMP_DIR") or os.path.join(os.path.expanduser("~"), "Documents", "SRERuntimeDump")
FULL_ITEMS = os.path.join(DUMP, "items_refl.tsv")
FULL_MODS = os.path.join(DUMP, "mods_refl.tsv")
APPLY = "--apply" in sys.argv
GUID_RE = re.compile(r"^[0-9a-fA-F]{8}-")

ITEM_TYPE = {"Weapon": 0, "Shield": 1, "Head": 2, "Armor": 3, "Ring": 4, "Amulet": 5,
             "Consumable": 6, "Material": 7, "Tool": 8, "Commodity": 9}
QUALITY = {"Common": 0, "Uncommon": 1, "Rare": 2, "Legendary": 3, "Mythic": 4}
MOD_TYPE = {"Prefix": 0, "Suffix": 1, "EndGame": 2}


def parse_dump_tsv(path, join_col, expected_cols=None):
    """Guid-per-line TSV; continuation lines (multi-line descriptions/names)
    are re-attached. When expected_cols is given, a continuation that would
    overrun it is the tail of a record broken by a real newline inside a text
    column: the leading extra cells fold back into the text column and the
    rest fill the remaining columns. Header lines are skipped."""
    if not os.path.exists(path):
        print("missing", path)
        return None
    raw = open(path, encoding="utf-8-sig").read().replace("\r\n", "\n").replace("\r", " ")
    recs, cur = [], None
    for line in raw.split("\n"):
        if not line.strip():
            continue
        parts = line.split("\t")
        if GUID_RE.match(parts[0]):
            cur = parts
            recs.append(cur)
        elif cur is not None:
            if expected_cols and len(cur) + len(parts) > expected_cols:
                overlap = len(cur) + len(parts) - expected_cols
                cur[join_col] += " " + " ".join(p.strip() for p in parts[:overlap])
                cur.extend(parts[overlap:])
            else:
                idx = min(join_col, len(cur) - 1)
                cur[idx] += " " + line.strip()
    return recs


def parse_refl(path):
    """guid \t name \t k=v ... ; returns {guid: {name, k:v}}."""
    raw = open(path, encoding="utf-8-sig").read().replace("\r\n", "\n").replace("\r", " ")
    out, cur = {}, None
    for line in raw.split("\n"):
        if not line.strip():
            continue
        parts = line.split("\t")
        if GUID_RE.match(parts[0]):
            e = {"__name": parts[1] if len(parts) > 1 else ""}
            for p in parts[2:]:
                k, _, v = p.partition("=")
                e[k] = v
            out[parts[0].lower()] = e
            cur = parts[0].lower()
        elif cur:
            out[cur]["__name"] += " " + line
    return out


def num(v):
    try:
        f = float(v)
        return int(f) if f == int(f) else f
    except (ValueError, TypeError):
        return 0


def load(name):
    return json.load(open(os.path.join(DB, name), encoding="utf-8"))


def save(name, data):
    with open(os.path.join(DB, name), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", name, len(data))


LIVE = {
    "fortunes": parse_dump_tsv(os.path.join(DUMP, "fortunes.tsv"), 2, expected_cols=8),
    "skills": parse_dump_tsv(os.path.join(DUMP, "skills.tsv"), 1),
    "items": parse_dump_tsv(os.path.join(DUMP, "items.tsv"), 1),
    "attrs": parse_dump_tsv(os.path.join(DUMP, "attrs.tsv"), 1),
}
if not LIVE["fortunes"]:
    sys.exit("No dump found in %s - run the snippets from tools/repl_dump_snippets.md first "
             "(or set SRE_DUMP_DIR)." % DUMP)

# ---- skills: add missing ----
skills = load("skills.json")
have = {e["Guid"].lower() for e in skills}
added = 0
for r in LIVE["skills"]:
    guid, skill_name = r[0], r[1]
    if guid.lower() in have:
        continue
    skills.append({"Guid": guid, "Name": skill_name, "SkillName": skill_name, "DamageType": "0"})
    added += 1
print("skills added", added)
if APPLY:
    save("skills.json", skills)

# ---- attrs: add missing ----
attrs = load("character_attributes.json")
have = {e["Guid"].lower() for e in attrs}
added = 0
for r in LIVE["attrs"]:
    guid, name = r[0], r[1]
    if guid.lower() in have:
        continue
    attrs.append({"Guid": guid, "Name": name})
    added += 1
print("attrs added", added)
if APPLY:
    save("character_attributes.json", attrs)

# ---- items: add missing using items_refl.tsv ----
if os.path.exists(FULL_ITEMS):
    items = load("items.json")
    have = {e["Guid"].lower() for e in items}
    tmpl = {k: 0 for k in items[0].keys()}
    fmap = parse_refl(FULL_ITEMS)
    renames = 0
    for e in items:
        g = e["Guid"].lower()
        if g in fmap and fmap[g]["__name"].strip() != (e.get("ItemName") or "").strip():
            renames += 1
            if renames <= 10:
                print("  item rename?", e.get("ItemName"), "->", fmap[g]["__name"])
    print("items renames:", renames)
    # merge authoritative EquipmentType into every known item (drives weapon icons)
    eq_missing = 0
    for e in items:
        eq = fmap.get(e["Guid"].lower(), {}).get("EquipmentType")
        if eq:
            e["EquipmentType"] = eq
        elif "EquipmentType" not in e:
            eq_missing += 1
    print("items without EquipmentType (non-weapons):", eq_missing)
    added = []
    for guid in [r[0] for r in LIVE["items"]]:
        g = guid.lower()
        if g in have or g not in fmap:
            continue
        fi = fmap[g]
        e = dict(tmpl)
        e["Guid"] = guid
        e["ItemName"] = fi["__name"]
        e["ItemType"] = ITEM_TYPE.get(fi.get("ItemType", ""), 9)
        e["Rarity"] = QUALITY.get(fi.get("Rarity", ""), 0)
        if fi.get("EquipmentType"):
            e["EquipmentType"] = fi["EquipmentType"]
        for k in ("ArmorRatio", "ArmorRatioShield", "Dexterity", "Intelligence", "Might",
                  "Reflex", "Vitality", "MagicArmorRatio", "MagicArmorRatioShield"):
            if k in fi:
                e[k] = num(fi[k])
        e["GrantedSkills"] = fi.get("GrantedSkills", "")
        e["OptionalDescription"] = fi.get("OptionalDescription", "")
        e["ScaledStats"] = fi.get("ScaledStats", "")
        items.append(e)
        added.append((fi["__name"], fi.get("ItemType"), fi.get("Rarity")))
    print("items added", added)
    if APPLY:
        save("items.json", items)
else:
    print("items_refl.tsv not present - skipping items (snippet #4)")

# ---- item_mods: diff against mods_refl.tsv ----
if os.path.exists(FULL_MODS):
    mods = load("item_mods.json")
    fmap = parse_refl(FULL_MODS)
    mp = {e["Guid"].lower(): e for e in mods}
    new = [k for k in fmap if k not in mp]
    gone = [mp[k].get("Name") for k in mp if k not in fmap]
    renames = [(mp[k].get("Name"), fmap[k]["__name"]) for k in mp
               if k in fmap and (mp[k].get("Name") or "").strip() != fmap[k]["__name"].strip()]
    print("mods: live", len(fmap), "db", len(mp), "new", len(new), "gone", len(gone), "renamed", len(renames))
    for k in new:
        fi = fmap[k]
        print("   NEW mod:", fi["__name"], "| type", fi.get("ItemModType"), "| rarity", fi.get("Rarity"))
        mods.append({"Guid": k, "Name": fi["__name"], "Description": fi.get("Description", ""),
                     "ItemModType": MOD_TYPE.get(fi.get("ItemModType", ""), 0),
                     "Rarity": QUALITY.get(fi.get("Rarity", ""), 0),
                     "SuffixPretext": fi.get("SuffixPretext", "")})
    for k, v in renames:
        print("   RENAMED:", k, "->", v)
    if APPLY:
        save("item_mods.json", mods)
else:
    print("mods_refl.tsv not present - skipping mods (snippet #5)")

# ---- fortune icons ----
def fname_for(sprite):  # same convention as tools/build_data.py
    return "f_" + re.sub(r"[^A-Za-z0-9]+", "_", sprite).strip("_") + ".png"


guid2sprite = {r[0]: r[5].strip() for r in LIVE["fortunes"] if len(r) > 5 and r[5].strip()}
if guid2sprite:
    if APPLY:
        with open("tools/fortune_icons.json", "w", encoding="utf-8") as fh:
            json.dump(guid2sprite, fh, ensure_ascii=False, indent=1, sort_keys=True)
    missing_png = [s for s in set(guid2sprite.values())
                   if not os.path.exists(os.path.join("content/fortunes", fname_for(s)))]
    if missing_png:
        print("icon PNGs missing - run:  python tools/extract_icons.py <game dir>  (missing %d: %s...)"
              % (len(missing_png), missing_png[:5]))
    icons = {g: "content/fortunes/" + fname_for(s) for g, s in sorted(guid2sprite.items())}
    js = ("// Generated by tools/update_db_from_dump.py from a live runtime dump. "
          "Do not edit by hand.\nwindow.SRSE_FORTUNE_ICONS = %s;\n"
          % json.dumps(icons, ensure_ascii=False))
    if APPLY:
        with open(os.path.join(DB, "fortune_icons.js"), "w", encoding="utf-8") as f:
            f.write(js)
        print("wrote fortune_icons.js", len(icons))
    else:
        print("fortune icons ready:", len(icons))

# ---- regenerate database.gen.js from the local JSONs ----
if APPLY:
    payload = {
        "ITEMS": load("items.json"),
        "ITEMS_MODS": load("item_mods.json"),
        "FORTUNES": load("fortunes.json"),
        "SKILLS": load("skills.json"),
        "CHARACTER_ATTRIBUTES": load("character_attributes.json"),
    }
    with open(os.path.join(DB, "database.gen.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generated by tools/update_db_from_dump.py from content/data/*.json "
                "(bundled so index.html works via file://). Do not edit by hand.\n")
        f.write("window.SRSE_DB = ")
        json.dump(payload, f, separators=(",", ":"), ensure_ascii=False)
        f.write(";\n")
    print("wrote database.gen.js", {k: len(v) for k, v in payload.items()})
