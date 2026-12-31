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

The game keeps one `LocalizationData` asset per language in its **Resources**
bundle (`Resources/Localization/LocalizationData<LanguageChoice>`), loaded on
demand. Entry `Key` is the English source text; `Value` is the translation
(that is why the game's own dictionary is not loaded for English at all).
The snippet below loads every language explicitly and writes
`Language \t Category \t EnglishKey \t Translation`:

```csharp
new System.Action(() => { var dir = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "SRERuntimeDump"); System.IO.Directory.CreateDirectory(dir); var sb = new System.Text.StringBuilder(); int n = 0; string[] langs = new string[] { "Chinese", "Japanese", "Korean", "German", "French", "Spanish", "Italian", "Polish", "PortugueseBrazil", "Russian", "TraditionalChinese", "SpanishLatinAmerica", "Turkish" }; foreach (var langName in langs) { var data = UnityEngine.Resources.Load("Localization/LocalizationData" + langName); if (data == null) { UnityEngine.Debug.Log("LOC: no table for " + langName); continue; } var t = data.GetType(); var df = t.GetField("LocalizationDictionary", System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance); var langsDict = df.GetValue(data) as System.Collections.IDictionary; if (langsDict == null) continue; foreach (System.Collections.DictionaryEntry lang in langsDict) { var cats = lang.Value as System.Collections.IDictionary; if (cats == null) continue; foreach (System.Collections.DictionaryEntry cat in cats) { var list = cat.Value as System.Collections.IList; if (list == null) continue; foreach (var e in list) { var et = e.GetType(); var kf = et.GetField("Key"); var vf = et.GetField("Value"); if (kf == null || vf == null) continue; string key = (string)kf.GetValue(e); string val = (string)vf.GetValue(e); if (string.IsNullOrEmpty(key) || string.IsNullOrEmpty(val)) continue; val = val.Replace("\r", " ").Replace("\n", " ").Replace("\t", " "); key = key.Replace("\r", " ").Replace("\n", " ").Replace("\t", " "); sb.Append(langName).Append('\t').Append(cat.Key).Append('\t').Append(key).Append('\t').Append(val).AppendLine(); n++; } } } } System.IO.File.WriteAllText(System.IO.Path.Combine(dir, "loc.tsv"), sb.ToString()); UnityEngine.Debug.Log("LOC TSV lines: " + n); }).Invoke();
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
