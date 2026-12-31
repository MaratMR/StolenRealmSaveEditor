// Attributes panel: level, gold, Might/Dexterity/Vitality/Intelligence/Reflex.
// Edits are written into the save immediately.
"use strict";

const ATTRIBUTE_FIELDS = [
    { key: "might",        guid: MIGHT_GUID,        min: 0,   max: 999 },
    { key: "dexterity",    guid: DEXTERITY_GUID,    min: 0,   max: 999 },
    { key: "vitality",     guid: VITALITY_GUID,     min: 0,   max: 999 },
    { key: "intelligence", guid: INTELLIGENCE_GUID, min: 0,   max: 999 },
    { key: "reflex",       guid: REFLEX_GUID,       min: 0,   max: 999 },
];

function attrInputEl(id) {
    return document.querySelector(`#attributes-panel input#${id}`);
}

function bindNumberInput(el, get, set, min, max) {
    if (min === undefined) min = el.min !== "" ? Number(el.min) : 0;
    if (max === undefined) max = el.max !== "" ? Number(el.max) : 9999;
    el.addEventListener("change", () => {
        const raw = Number(el.value);
        if (!Number.isFinite(raw)) { el.value = get(); return; }
        const v = Math.min(max, Math.max(min, Math.round(raw)));
        el.value = v;
        set(v);
        markDirty();
    });
}

function initAttributesPanel() {
    const levelEl = attrInputEl("level");
    bindNumberInput(levelEl,
        () => SAVE_STATE.json?.ExperienceLevel ?? 1,
        v => { SAVE_STATE.json.ExperienceLevel = v; });

    const goldEl = attrInputEl("gold");
    bindNumberInput(goldEl,
        () => SAVE_STATE.json?.AttributesAndSkills?.[GOLD_GUID] ?? 0,
        v => { SAVE_STATE.json.AttributesAndSkills[GOLD_GUID] = v; });

    for (const f of ATTRIBUTE_FIELDS) {
        const el = attrInputEl(f.key);
        bindNumberInput(el,
            () => SAVE_STATE.json?.AttributesAndSkills?.[f.guid] ?? f.min,
            v => { SAVE_STATE.json.AttributesAndSkills[f.guid] = v; },
            f.min, f.max);

        const group = el.closest(".stepper");
        group.querySelector(".dec-btn").addEventListener("click", () => {
            el.value = Math.max(f.min, Number(el.value || 0) - 1);
            el.dispatchEvent(new Event("change"));
        });
        group.querySelector(".inc-btn").addEventListener("click", () => {
            el.value = Math.min(f.max, Number(el.value || 0) + 1);
            el.dispatchEvent(new Event("change"));
        });
    }

    // generic steppers (stacks / item level) get +/- behaviour via delegation
    document.body.addEventListener("click", e => {
        const btn = e.target.closest(".stepper .dec-btn, .stepper .inc-btn");
        if (!btn || btn.closest("#attributes-panel")) return;
        const input = btn.parentElement.querySelector("input");
        const min = input.min !== "" ? Number(input.min) : 0;
        const max = input.max !== "" ? Number(input.max) : 9999;
        const step = btn.classList.contains("inc-btn") ? 1 : -1;
        input.value = Math.min(max, Math.max(min, Number(input.value || 0) + step));
        input.dispatchEvent(new Event("change"));
    });
}

function loadAttributes() {
    const attrs = SAVE_STATE.json.AttributesAndSkills ?? {};
    attrInputEl("level").value = Math.round(Number(SAVE_STATE.json.ExperienceLevel) || 1);
    attrInputEl("gold").value = Math.floor(Number(attrs[GOLD_GUID]) || 0);
    for (const f of ATTRIBUTE_FIELDS) {
        attrInputEl(f.key).value = Math.round(Number(attrs[f.guid]) || f.min);
    }
}
