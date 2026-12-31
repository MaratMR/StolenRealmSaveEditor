#!/usr/bin/env python3
"""Extract icon PNGs out of a Stolen Realm install (Unity asset files).

Usage:
    python tools/extract_icons.py "E:/SteamLibrary/steamapps/common/Stolen Realm"

Requires: pip install UnityPy  (and a local copy of the game).

Two jobs:
  1. Generic item-type icons (sprite names like "Sword NC", "Ring NC",
     "Unarmed") are written to content/ (overwriting the placeholders).
  2. Fortune icons listed in tools/fortune_icons.json (Fortune GUID -> game
     sprite name) are written to content/fortunes/f_<sprite>.png.

Provenance: tools/fortune_icons.json (Fortune GUID -> real sprite name) is
captured from the live game tables with the UnityExplorer C# console snippets
in tools/repl_dump_snippets.md and applied by tools/update_db_from_dump.py.
The Fortune -> Sprite link itself is Odin-serialized inside resources.assets
and cannot be parsed offline, which is why the live dump is required.

The script is crash-tolerant: UnityPy sometimes segfaults on the 1.7 GB
resources.assets, so progress is checkpointed to content/.extracted.json and
the script can simply be re-run (several times) to finish.
"""

import json
import os
import re
import sys

GAME_DEFAULT = r"E:/SteamLibrary/steamapps/common/Stolen Realm"

TYPE_ICONS = {
    "Sword NC": "sword.png",
    "Axe NC": "axe.png",
    "Bow NC": "bow.png",
    "Staff NC": "staff.png",
    "wand NC": "wand.png",
    "Polearm NC": "spear.png",
    "Gun NC": "gun.png",
    "Hammer NC": "hammer.png",
    "Shield NC": "shield.png",
    "Helm NC": "head.png",
    "armor NC": "chest.png",
    "Ring NC": "ring.png",
    "Amulet NC": "amulet.png",
    "Potion NC": "consumable.png",
    "Material": "material.png",
    "gem": "commodity.png",
    "Unarmed": "fist.png",
    "Star Icon": "fortunes/default.png",
}

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def fname_for(sprite):
    return "f_" + re.sub(r"[^A-Za-z0-9]+", "_", sprite).strip("_") + ".png"


def save_sprite(env_by_pid, reader, out_path):
    """Save a Sprite object cropped to its rect."""
    d = reader.read()
    tex_pptr = d.m_RD.texture
    tex = env_by_pid[tex_pptr.m_PathID].read()
    img = tex.image
    r = d.m_Rect
    x, y = int(r.x), int(r.y)
    w, h = int(r.width), int(r.height)
    if (x, y) != (0, 0) or (w, h) != (img.width, img.height):
        img = img.crop((x, y, x + w, y + h))
    img.save(out_path)


def main():
    try:
        import UnityPy
    except ImportError:
        sys.exit("UnityPy is required:  pip install UnityPy")

    game_dir = sys.argv[1] if len(sys.argv) > 1 else GAME_DEFAULT
    data_dir = os.path.join(game_dir, "Stolen Realm_Data")
    if not os.path.isdir(data_dir):
        sys.exit("not a Stolen Realm install: " + data_dir)

    with open(os.path.join(REPO, "tools", "fortune_icons.json"), encoding="utf-8") as fh:
        fortune_map = json.load(fh)  # guid -> sprite name

    wanted = dict(TYPE_ICONS)  # sprite -> relative output path under content/
    for sprite in set(fortune_map.values()):
        wanted[sprite] = os.path.join("fortunes", fname_for(sprite)).replace("\\", "/")

    os.makedirs(os.path.join(REPO, "content", "fortunes"), exist_ok=True)
    progress_path = os.path.join(REPO, "content", ".extracted.json")
    done = json.load(open(progress_path, encoding="utf-8")) if os.path.exists(progress_path) else {}

    for asset in ("resources.assets", "sharedassets0.assets", "sharedassets1.assets"):
        path = os.path.join(data_dir, asset)
        if not os.path.exists(path):
            continue
        print("scanning", asset, flush=True)
        env = UnityPy.load(path)
        sprites = {}
        for obj in env.objects:
            if obj.type.name != "Sprite":
                continue
            try:
                name = obj.read().m_Name
            except Exception:
                continue
            if name in wanted and name not in done:
                sprites.setdefault(name, obj.path_id)
        if not sprites:
            continue
        env_by_pid = {o.path_id: o for o in env.objects}
        for sprite, pid in sprites.items():
            try:
                save_sprite(env_by_pid, env_by_pid[pid], os.path.join(REPO, "content", wanted[sprite]))
            except Exception as e:
                print("FAIL", sprite, repr(e)[:120], flush=True)
                continue
            done[sprite] = wanted[sprite]
            json.dump(done, open(progress_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            print("OK", sprite, "->", wanted[sprite], flush=True)

    missing = sorted(set(wanted) - set(done))
    if missing:
        json.dump(done, open(progress_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("STILL MISSING (re-run this script to continue; UnityPy segfaults are expected):", missing)
        sys.exit(1)
    if os.path.exists(progress_path):
        os.remove(progress_path)
    print("all icons extracted")


if __name__ == "__main__":
    main()
