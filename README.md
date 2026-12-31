# Stolen Realm Save Editor

A browser-based save editor for the game **Stolen Realm**: inventory, equipment,
character attributes, gold, level and fortunes. The editor is fully client-side —
your save file is processed in the browser and never sent anywhere. It runs as an
ordinary static site (HTML + JS + JSON, no build step, no backend).

## Where the game saves are located

One file = one character:

```
C:\Users\<user>\AppData\LocalLow\Burst2Flame Entertainment\Stolen Realm\Character0.json
...
C:\Users\<user>\AppData\LocalLow\Burst2Flame Entertainment\Stolen Realm\Character5.json
```

Pick the file via the drop zone on the page or through the open dialog.

## How to use

1. Open `index.html` (see "Running" below).
2. Drag a `Character*.json` file into the drop zone.
3. Edit whatever you need. You can also drag & drop: inventory item → equipment
   slot (only its slot type is accepted), equipped item → inventory to unequip,
   fortune → one of the 4 fortune slots (the displaced one swaps back).
4. Press **Download save** — the file is saved under the same name.
5. Close the game, make a copy of the original file, then replace it in the game folder.

> **Warning.** Always keep a backup of the original before replacing it. Leave the
> `.backup` files that the game creates on its own untouched. The editor does not
> understand some save fields (quests, skills, etc.) — they are preserved as-is,
> byte for byte.

## Running

Just open `index.html` in a browser (double-click it). The game databases are
bundled as a plain script (`content/data/database.gen.js`), so no local server
is needed. Or publish on GitHub Pages and use it online (see below).

To regenerate the bundled databases from the community Google Sheet:
`python tools/build_data.py`.

## Publishing on GitHub Pages

Everything is static and uses relative paths only, so the site works under any
base path, e.g. `https://<user>.github.io/stolen-realm-save-editor/` — the
route is simply the repository name, so name the repo the way you want the URL
to read.

```bash
git push -u origin main
```

Then on GitHub: **Settings → Pages → Source: Deploy from a branch →
`main` / `(root)` → Save**. No `docs/` folder and no build step are needed;
the `.nojekyll` file at the repo root tells Pages to serve the files as-is.

## Icons

The PNGs in `content/` are real game sprites extracted from the game's Unity
asset files (thanks to [UnityPy](https://github.com/Cartographia/UnityPy)), not
redrawn placeholders:

- Item-type silhouettes (`sword.png`, `ring.png`, `consumable.png`, …) and the
  default fortune icon come from `resources.assets`.
- Per-fortune icons live in `content/fortunes/` and are selected by a mapping
  in `tools/fortune_icons.json` (Fortune GUID → game sprite name), rendered via
  the generated `content/data/fortune_icons.js`.

After a game update, re-extract the art with:

```bash
pip install UnityPy
python tools/extract_icons.py "E:/SteamLibrary/steamapps/common/Stolen Realm"
python tools/update_db_from_dump.py --apply   # rewrites content/data/fortune_icons.js
```

`extract_icons.py` checkpoints progress, so just re-run it if UnityPy crashes
on the 1.7 GB `resources.assets`.

**Exact fortune icons** come from the live game tables (the Fortune → Sprite
link is Odin-serialized inside `resources.assets` and cannot be parsed
offline). They were captured with the UnityExplorer C# console snippets in
`tools/repl_dump_snippets.md`; `tools/extract_icons.py` then pulls the named
sprites out of `resources.assets` and writes the PNGs into `content/fortunes/`.
`content/data/fortune_icons.js` maps every Fortune GUID to its real icon and
`content/fortunes/default.png` is the fallback.

## Data (item databases)

The databases of items, mods, fortunes, skills and attributes live in
`content/data/*.json` and are bundled into `content/data/database.gen.js`
(loaded inline so the editor also works via `file://`). The current snapshot
was refreshed **2026-12-31** directly from the live tables of game build
**12/4/2026** (UnityExplorer runtime dump): 907 items, 286 item mods, 83
fortunes, 455 skills (incl. the Bard class), 334 attributes.

To refresh again after a game update (offline asset parsing does not work —
the tables are Odin-serialized ScriptableObjects with stripped type trees):

1. Install [BepInEx 5](https://bepinex.io) + UnityExplorer in the game.
2. Start the game, enter a world, press F7 and run the five snippets from
   `tools/repl_dump_snippets.md` in the C# Console (press **Compile** — it
   compiles and executes). Files land in `Documents\SRERuntimeDump\`
   (watch out: that may be `%USERPROFILE%\OneDrive\Documents\...`).
3. The updater reads the dump from `%USERPROFILE%\Documents\SRERuntimeDump`
   by default (override with the `SRE_DUMP_DIR` environment variable), then:

```bash
python tools/update_db_from_dump.py           # dry run: shows the diff only
python tools/update_db_from_dump.py --apply   # updates JSON + rebuilds the bundles
```

(`tools/build_data.py` regenerates the databases from the upstream community
Google Sheet instead — either source is fine, the JSON schema is the same.)

## Limitations

- Only one `Character*.json` can be edited at a time (the shared stash
  `ItemStash.json` is not supported).
- No character preview — numbers and lists only.

## Disclaimer

This is an unofficial, non-commercial fan tool. **Stolen Realm** and all game
assets referenced by this repository (sprite PNGs under `content/`, item and
fortune data under `content/data/`, extracted from a legally purchased copy of
the game for interoperability purposes) are copyright
[Burst2Flame Entertainment](https://www.burst2flame.com). The editor only
modifies your own save files. If you are the rights holder and want any
material removed, open an issue and it will be taken down.
