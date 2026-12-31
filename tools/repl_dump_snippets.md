# UnityExplorer C# Console dump snippets

Capture path: start the game, enter a world (table values are filled from the
Odin blobs at world load, not in the main menu), press **F7**, open the
**C# Console** tab, paste **one line at a time** and press **Compile** (it
compiles *and executes*). Output goes to `Documents\SRERuntimeDump\` — which
on OneDrive-redirected machines is `%USERPROFILE%\OneDrive\Documents\...`

Do not use the Newtonsoft object dump — computed properties like
`ActionInfo.IsShapeshift` throw during serialization; the reflection dumps
below read public *fields* only and never compute game logic.

## 1. Fortunes (name, description, icon, rarity, expiry)

```csharp
new System.Action(() => { var dir = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "SRERuntimeDump"); System.IO.Directory.CreateDirectory(dir); var sb = new System.Text.StringBuilder(); sb.AppendLine("guid\tname\tdesc\ticon\ticonRect\ticonTex\trarity\texpire"); int n = 0; foreach (var s in Burst2Flame.Game.Instance.Fortunes) { if (s == null) continue; n++; sb.AppendLine(s.Guid + "\t" + s.Name + "\t" + (s.Description ?? "").Replace("\n", " ").Replace("\t", " ") + "\t" + (s.StatusIcon == null ? "" : s.StatusIcon.name) + "\t" + (s.StatusIcon == null ? "" : s.StatusIcon.rect.ToString()) + "\t" + (s.StatusIcon == null ? "" : (s.StatusIcon.texture != null ? s.StatusIcon.texture.name : "")) + "\t" + s.Rarity + "\t" + s.ExpireType); } System.IO.File.WriteAllText(System.IO.Path.Combine(dir, "fortunes.tsv"), sb.ToString()); UnityEngine.Debug.Log("FORTUNES TSV: " + n); }).Invoke();
```

## 2. Skills (with icon sprite references)

```csharp
new System.Action(() => { var dir = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "SRERuntimeDump"); var sb = new System.Text.StringBuilder(); sb.AppendLine("guid\tname\ticon\ticonRect\ticonTex"); foreach (var s in Burst2Flame.Game.Instance.Skills) { if (s == null) continue; sb.AppendLine(s.Guid + "\t" + s.SkillName + "\t" + (s.Icon == null ? "" : s.Icon.name) + "\t" + (s.Icon == null ? "" : s.Icon.rect.ToString()) + "\t" + (s.Icon == null ? "" : (s.Icon.texture != null ? s.Icon.texture.name : ""))); } System.IO.File.WriteAllText(System.IO.Path.Combine(dir, "skills.tsv"), sb.ToString()); UnityEngine.Debug.Log("SKILLS TSV done"); }).Invoke();
```

## 3. Items and attributes (guid + name)

```csharp
new System.Action(() => { var dir = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "SRERuntimeDump"); var s1 = new System.Text.StringBuilder(); foreach (var i in Burst2Flame.Game.Instance.Items) if (i != null) s1.AppendLine(i.Guid + "\t" + i.name); System.IO.File.WriteAllText(System.IO.Path.Combine(dir, "items.tsv"), s1.ToString()); var s3 = new System.Text.StringBuilder(); foreach (var a in Burst2Flame.Game.Instance.CharacterAttributes) if (a != null) s3.AppendLine(a.Guid + "\t" + a.name); System.IO.File.WriteAllText(System.IO.Path.Combine(dir, "attrs.tsv"), s3.ToString()); UnityEngine.Debug.Log("ITEMS+ATTRS TSV done"); }).Invoke();
```

## 4. Items (full public fields, for new-item stat values)

```csharp
new System.Action(() => { var dir = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "SRERuntimeDump"); var flags = System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance; var sb = new System.Text.StringBuilder(); foreach (var i in Burst2Flame.Game.Instance.Items) { if (i == null) continue; sb.Append(i.Guid).Append('\t').Append(i.name); foreach (var f in i.GetType().GetFields(flags)) { object v = null; try { v = f.GetValue(i); } catch { } string s; if (v == null) s = ""; else if (v is string) s = (string)v; else if (v is System.Collections.IDictionary) s = ""; else if (v is System.Collections.IEnumerable) { var parts = new System.Collections.Generic.List<string>(); foreach (var o in (System.Collections.IEnumerable)v) parts.Add(o == null ? "" : (o is UnityEngine.Object ? ((UnityEngine.Object)o).name : o.ToString())); s = string.Join(";", parts); } else s = v.ToString(); s = s.Replace("\r", " ").Replace("\n", " ").Replace("\t", " "); sb.Append('\t').Append(f.Name).Append('=').Append(s); } sb.AppendLine(); } System.IO.File.WriteAllText(System.IO.Path.Combine(dir, "items_refl.tsv"), sb.ToString()); UnityEngine.Debug.Log("ITEMS REFL OK"); }).Invoke();
```

## 5. Item mods (full public fields)

```csharp
new System.Action(() => { var dir = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "SRERuntimeDump"); var flags = System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance; var sb = new System.Text.StringBuilder(); foreach (var m in Burst2Flame.Game.Instance.ItemMods) { if (m == null) continue; sb.Append(m.Guid).Append('\t').Append(m.name); foreach (var f in m.GetType().GetFields(flags)) { object v = null; try { v = f.GetValue(m); } catch { } string s; if (v == null) s = ""; else if (v is string) s = (string)v; else if (v is System.Collections.IDictionary) s = ""; else if (v is System.Collections.IEnumerable) { var parts = new System.Collections.Generic.List<string>(); foreach (var o in (System.Collections.IEnumerable)v) parts.Add(o == null ? "" : (o is UnityEngine.Object ? ((UnityEngine.Object)o).name : o.ToString())); s = string.Join(";", parts); } else s = v.ToString(); s = s.Replace("\r", " ").Replace("\n", " ").Replace("\t", " "); sb.Append('\t').Append(f.Name).Append('=').Append(s); } sb.AppendLine(); } System.IO.File.WriteAllText(System.IO.Path.Combine(dir, "mods_refl.tsv"), sb.ToString()); UnityEngine.Debug.Log("MODS REFL OK"); }).Invoke();
```

## 6. Localization (UI strings, all languages)

The game localizes through its own `LocalizationData` ScriptableObjects
(`LanguageChoice` -> category -> entries with `Key`/`Value`), Odin-serialized
like the tables — offline parsing does not work, so dump it live. The snippet
captures **every** language the game ships (EN, RU, DE, FR, ES, IT, PL, PT-BR,
TR, ZH, ZH-TW, JA, KO, ES-419). Run it once in the C# console:

```csharp
new System.Action(() => { var dir = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "SRERuntimeDump"); System.IO.Directory.CreateDirectory(dir); var t = System.Type.GetType("LocalizationData, Assembly-CSharp"); if (t == null) { UnityEngine.Debug.Log("LOC: type not found"); return; } var df = t.GetField("LocalizationDictionary", System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance); var sb = new System.Text.StringBuilder(); int n = 0; foreach (var obj in UnityEngine.Resources.FindObjectsOfTypeAll(t)) { var langs = df.GetValue(obj) as System.Collections.IDictionary; if (langs == null) continue; foreach (System.Collections.DictionaryEntry lang in langs) { string lname = lang.Key.ToString(); if (lname == "Default" || lname == "Test") continue; var cats = lang.Value as System.Collections.IDictionary; if (cats == null) continue; foreach (System.Collections.DictionaryEntry cat in cats) { var list = cat.Value as System.Collections.IList; if (list == null) continue; foreach (var e in list) { var et = e.GetType(); var kf = et.GetField("Key"); var vf = et.GetField("Value"); if (kf == null || vf == null) continue; string key = (string)kf.GetValue(e); string val = (string)vf.GetValue(e); if (string.IsNullOrEmpty(key) || string.IsNullOrEmpty(val)) continue; val = val.Replace("\r", " ").Replace("\n", " ").Replace("\t", " "); sb.Append(lname).Append('\t').Append(cat.Key).Append('\t').Append(key).Append('\t').Append(val).AppendLine(); n++; } } } } System.IO.File.WriteAllText(System.IO.Path.Combine(dir, "loc.tsv"), sb.ToString()); UnityEngine.Debug.Log("LOC TSV lines: " + n); }).Invoke();
```

## Afterwards

- `tools/update_db_from_dump.py` consumes the TSVs (dump folder defaults to
  `%USERPROFILE%\Documents\SRERuntimeDump`, override with `SRE_DUMP_DIR`) and
  prints the diff; `--apply` updates `content/data/*.json`,
  `tools/fortune_icons.json` and both JS bundles.
- `tools/build_l10n.py` turns `loc.tsv` into `content/data/l10n.gen.js` — the
  Russian UI strings of the editor, matched to the editor's English labels.
- The `icon`/`iconTex` columns of `fortunes.tsv` drive `tools/extract_icons.py`
  (UnityPy over `resources.assets`; re-run on segfaults) to refresh the real
  fortune icon PNGs in `content/fortunes/`.
