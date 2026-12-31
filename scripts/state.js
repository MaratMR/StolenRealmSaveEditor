// Global editor state: the loaded save object + bookkeeping.
"use strict";

const SAVE_STATE = {
    json: null,        // parsed Character*.json (edited in place)
    fileName: null,    // original file name, reused on download
    dirty: false,
};

// Item shape used when creating brand-new inventory entries (key order mirrors game saves).
function makeNewItemEntry(itemGuid, itemLevel, hardcoreSetting) {
    return {
        ItemGuid: itemGuid,
        TransmogItemGuid: null,
        Equipped: false,
        EquippedSlotIndex: -1,
        NumStacks: 1,
        ItemLevel: itemLevel,
        ItemModID: null,
        TimeAcquiredString: nowGameTimeString(),
        ItemModIDs: [],
        HardcoreSetting: hardcoreSetting,
        IsFromPreset: false,
    };
}

// Game writes "10/24/2025 14:06:27"
function nowGameTimeString() {
    const d = new Date();
    const p = n => String(n).padStart(2, "0");
    return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function markDirty() {
    SAVE_STATE.dirty = true;
    if (typeof scheduleDraftSave === "function") scheduleDraftSave();
    const btn = document.getElementById("download-btn");
    if (btn) btn.classList.add("dirty");
}

// Drag&drop context, shared between inventory / equipment / fortunes.
// kind: "inv" (idx into save.Items) | "equipped" (slot) | "fortune" (idx into FortuneSaveData)
let dragCtx = null;

// highlight valid drop targets as soon as a drag starts
function clearDropTargets() {
    document.querySelectorAll(".drop-target").forEach(el => el.classList.remove("drop-target"));
}

function characterLevel() {
    const lv = Number(SAVE_STATE.json?.ExperienceLevel);
    return Number.isFinite(lv) ? Math.max(1, Math.floor(lv)) : 1;
}

function existingHardcoreSetting() {
    const items = SAVE_STATE.json?.Items ?? [];
    return items.length && Number.isFinite(items[0].HardcoreSetting) ? items[0].HardcoreSetting : 2;
}
