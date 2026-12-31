// Fortunes panel: list of FortuneSaveData entries with level editing,
// equip toggles (4 slots) and add/remove.
"use strict";

const fortunesListEl = document.getElementById("fortunes-list");
const panelSlotsEl = document.getElementById("fortunes-equipped");
const modalSlotsEl = document.getElementById("fortune-modal-slots");
const fortunesCountEl = document.getElementById("fortunes-count");
const addFortuneBtnEl = document.getElementById("add-fortune-btn");
const fortuneModalEl = document.getElementById("fortune-modal");
const poolEl = document.getElementById("fortunes-pool");
const fortuneExpanded = new Set();

const slotContainers = [panelSlotsEl, modalSlotsEl];

function openFortuneModal() {
    renderFortunes();
    fortuneModalEl.hidden = false;
}
function closeFortuneModal() {
    fortuneModalEl.hidden = true;
}

document.getElementById("manage-fortunes-btn").addEventListener("click", openFortuneModal);
fortuneModalEl.querySelector(".picker-close").addEventListener("click", closeFortuneModal);
fortuneModalEl.addEventListener("click", e => { if (e.target === fortuneModalEl) closeFortuneModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !fortuneModalEl.hidden) closeFortuneModal(); });

const FORTUNE_SLOTS = 4;

function freeFortuneSlot() {
    const used = new Set((SAVE_STATE.json?.FortuneSaveData ?? [])
        .filter(f => f.IsEquipped && f.EquippedSlotIndex >= 0)
        .map(f => f.EquippedSlotIndex));
    for (let s = 0; s < FORTUNE_SLOTS; s++) {
        if (!used.has(s)) return s;
    }
    return -1;
}

function equipFortuneAtSlot(f, slot) {
    const prev = SAVE_STATE.json.FortuneSaveData
        .find(x => x !== f && x.IsEquipped && x.EquippedSlotIndex === slot);
    const oldSlot = Number(f.EquippedSlotIndex) ?? -1;
    if (prev) {
        // swap: previous occupant takes the dragged fortune's old slot (or unequips)
        prev.EquippedSlotIndex = oldSlot >= 0 ? oldSlot : -1;
        prev.IsEquipped = oldSlot >= 0;
    }
    f.EquippedSlotIndex = slot;
    f.IsEquipped = true;
    markDirty();
    renderFortunes();
}

function renderFortuneSlots(list) {
    for (const container of slotContainers) {
        container.innerHTML = "";
        for (let s = 0; s < FORTUNE_SLOTS; s++) {
            const f = list.find(f => f.IsEquipped && f.EquippedSlotIndex === s);
            const box = document.createElement("div");
            box.className = "fslot" + (f ? " fslot-filled" : "");
            box.dataset.slot = String(s);
            if (f) box.draggable = true; // filled slots can be dragged to swap
            const db = f ? DB.fortuneByGuid.get(f.Guid) : null;
            box.innerHTML = f
                ? `<img class="ficon" src="${fortuneIconPath(f.Guid)}" alt="" draggable="false">
                   <span class="fmeta">
                     <span class="item-title ${db ? rarityClass(db.Rarity) : "rarity-unknown"}">${escapeHtml(db ? tn(db.Name) : t("Unknown"))}</span>
                     <span class="fslot-level">${tf("Lv {0}", Math.round(Number(f.Level) || 1))}</span>
                   </span>
                   <button type="button" class="chip-x" data-action="unequip-fortune" data-slot="${s}" title="${t("Unequip")}">✕</button>`
                : `<span class="fslot-empty">${tf("Slot {0} — empty", s + 1)}</span>`;
            container.appendChild(box);
        }
    }
}

// fortune rows and filled slot boxes are draggable onto slot boxes
fortunesListEl.addEventListener("dragstart", e => {
    const head = e.target.closest(".fortune-head");
    if (!head || !SAVE_STATE.json) return;
    dragCtx = { kind: "fortune", idx: Number(head.closest(".fortune-row").dataset.idx) };
    head.classList.add("dragging");
    try { e.dataTransfer.setData("text/plain", "sre-fortune"); } catch {}
    e.dataTransfer.effectAllowed = "move";
    markFortuneSlotsReady();
});
fortunesListEl.addEventListener("dragend", e => {
    e.target.closest?.(".fortune-head")?.classList.remove("dragging");
    dragCtx = null;
    clearDropTargets();
});

function markFortuneSlotsReady() {
    slotContainers.forEach(c => c.querySelectorAll(".fslot").forEach(b => b.classList.add("drop-target")));
}

function fortuneIconPath(guid) {
    const icons = window.SRSE_FORTUNE_ICONS || {};
    return icons[guid] || "content/fortunes/default.png";
}

for (const slotsEl of slotContainers) {
    slotsEl.addEventListener("dragstart", e => {
        const box = e.target.closest(".fslot-filled");
        if (!box || !SAVE_STATE.json) return;
        const slot = Number(box.dataset.slot);
        const f = SAVE_STATE.json.FortuneSaveData.find(x => x.IsEquipped && x.EquippedSlotIndex === slot);
        if (!f) return;
        dragCtx = { kind: "fortune", idx: SAVE_STATE.json.FortuneSaveData.indexOf(f) };
        box.classList.add("dragging");
        try { e.dataTransfer.setData("text/plain", "sre-fortune"); } catch {}
        e.dataTransfer.effectAllowed = "move";
        markFortuneSlotsReady();
    });
    slotsEl.addEventListener("dragend", e => {
        e.target.closest?.(".fslot")?.classList.remove("dragging");
        dragCtx = null;
        clearDropTargets();
    });

    slotsEl.addEventListener("dragover", e => {
        const box = e.target.closest(".fslot");
        slotsEl.querySelectorAll(".fslot").forEach(b => b.classList.remove("drop-hot"));
        if (!box || dragCtx?.kind !== "fortune") return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        box.classList.add("drop-hot");
    });
    slotsEl.addEventListener("dragleave", e => {
        e.target.closest?.(".fslot")?.classList.remove("drop-hot");
    });
    slotsEl.addEventListener("drop", e => {
        slotsEl.querySelectorAll(".fslot").forEach(b => b.classList.remove("drop-hot"));
        const box = e.target.closest(".fslot");
        if (!box || dragCtx?.kind !== "fortune" || !SAVE_STATE.json) return;
        e.preventDefault();
        const f = SAVE_STATE.json.FortuneSaveData[dragCtx.idx];
        dragCtx = null;
        clearDropTargets();
        if (f) equipFortuneAtSlot(f, Number(box.dataset.slot));
    });

    slotsEl.addEventListener("click", e => {
        const btn = e.target.closest("[data-action='unequip-fortune']");
        if (btn && SAVE_STATE.json) {
            const slot = Number(btn.dataset.slot);
            const f = (SAVE_STATE.json.FortuneSaveData ?? []).find(x => x.IsEquipped && x.EquippedSlotIndex === slot);
            if (f) {
                f.IsEquipped = false;
                f.EquippedSlotIndex = -1;
                markDirty();
                renderFortunes();
            }
            return;
        }
        // clicking a slot in the dock panel opens the manager
        if (slotsEl === panelSlotsEl && e.target.closest(".fslot")) openFortuneModal();
    });
}

function renderFortunePool(list) {
    poolEl.innerHTML = "";
    const pool = list
        .map((f, idx) => ({ f, idx }))
        .filter(({ f }) => !f.IsEquipped)
        .sort((a, b) => nameCollator.compare(DB.fortuneByGuid.get(a.f.Guid)?.Name ?? "", DB.fortuneByGuid.get(b.f.Guid)?.Name ?? ""));
    for (const { f, idx } of pool) {
        const db = DB.fortuneByGuid.get(f.Guid);
        const chip = document.createElement("span");
        chip.className = "fchip";
        chip.draggable = true;
        chip.dataset.idx = String(idx);
        chip.title = t("Drag onto a slot to equip (click to open the manager)");
        chip.innerHTML = `<img src="${fortuneIconPath(f.Guid)}" alt="" draggable="false">
            <span class="fchip-name ${db ? rarityClass(db.Rarity) : "rarity-unknown"}">${escapeHtml(db ? tn(db.Name) : t("Unknown"))}</span>`;
        poolEl.appendChild(chip);
    }
}

poolEl.addEventListener("dragstart", e => {
    const chip = e.target.closest(".fchip");
    if (!chip || !SAVE_STATE.json) return;
    dragCtx = { kind: "fortune", idx: Number(chip.dataset.idx) };
    chip.classList.add("dragging");
    try { e.dataTransfer.setData("text/plain", "sre-fortune"); } catch {}
    e.dataTransfer.effectAllowed = "move";
    markFortuneSlotsReady();
});
poolEl.addEventListener("dragend", e => {
    e.target.closest?.(".fchip")?.classList.remove("dragging");
    dragCtx = null;
    clearDropTargets();
});
poolEl.addEventListener("click", () => openFortuneModal());

// Hide the chip pool only when the fortunes panel is genuinely too short for
// it (a crippled half-row of chips looks bad); driven by real panel height,
// not viewport media queries, so big windows always show the full pool.
function applyFortuneCompact() {
    const panel = document.getElementById("fortunes-panel");
    if (panel) panel.classList.toggle("compact", panel.clientHeight < 300);
}
window.addEventListener("resize", () => requestAnimationFrame(applyFortuneCompact));
// Fallback: some environments (zoom via OS, CDP metrics, restore from tray) skip
// resize events; a 400 ms check keeps the compact state honest at negligible cost.
setInterval(applyFortuneCompact, 400);

function renderFortunes() {
    const list = SAVE_STATE.json?.FortuneSaveData ?? [];
    const equippedCount = list.filter(f => f.IsEquipped).length;
    fortunesCountEl.textContent = tf("Total: {0} · Equipped: {1}/{2}", list.length, equippedCount, FORTUNE_SLOTS);

    renderFortuneSlots(list);
    renderFortunePool(list);

    fortunesListEl.innerHTML = "";
    const sorted = list
        .map((f, idx) => ({ f, idx }))
        .sort((a, b) => (Number(b.f.IsEquipped) - Number(a.f.IsEquipped)) ||
            nameCollator.compare(DB.fortuneByGuid.get(a.f.Guid)?.Name ?? "", DB.fortuneByGuid.get(b.f.Guid)?.Name ?? ""));

    for (const { f, idx } of sorted) {
        const db = DB.fortuneByGuid.get(f.Guid) ?? null;
        const name = db ? tn(db.Name) : `Unknown (${String(f.Guid).slice(0, 8)}…)`;
        const open = fortuneExpanded.has(f.Guid);
        const row = document.createElement("div");
        row.className = "fortune-row";
        row.dataset.idx = String(idx);
        row.innerHTML = `
            <button type="button" class="fortune-head${f.IsEquipped ? " equipped" : ""}" data-action="toggle-open" draggable="true">
                <img class="ficon" src="${fortuneIconPath(f.Guid)}" alt="" draggable="false">
                <span class="item-title ${db ? rarityClass(db.Rarity) : "rarity-unknown"}">${escapeHtml(name)}</span>
                ${f.IsEquipped ? `<span class="fortune-slot-badge">${tf("slot {0}", f.EquippedSlotIndex)}</span>` : ""}
            </button>
            <label class="field-label tiny-label">${t("Level")}
                <span class="stepper">
                    <button type="button" class="dec-btn">−</button>
                    <input type="number" min="1" max="30" step="1" data-field="fortune-level" value="${Math.round(Number(f.Level) || 1)}">
                    <button type="button" class="inc-btn">+</button>
                </span>
            </label>
            <label class="field-label tiny-label check-label">
                <input type="checkbox" data-field="fortune-equip" ${f.IsEquipped ? "checked" : ""}> ${t("Equip")}
            </label>
            <button type="button" class="game-btn tiny danger" data-action="del-fortune">${t("Delete")}</button>
            <div class="fortune-desc"${open ? "" : " hidden"}>${db ? gameTextToHtml(db.Description) : ""}</div>`;
        fortunesListEl.appendChild(row);
    }
    applyFortuneCompact();
}

fortunesListEl.addEventListener("click", e => {
    if (!SAVE_STATE.json) return;

    const openBtn = e.target.closest("[data-action='toggle-open']");
    if (openBtn) {
        const row = openBtn.closest(".fortune-row");
        const f = SAVE_STATE.json.FortuneSaveData[Number(row.dataset.idx)];
        if (!f) return;
        const desc = row.querySelector(".fortune-desc");
        if (fortuneExpanded.has(f.Guid)) {
            fortuneExpanded.delete(f.Guid);
            desc.hidden = true;
        } else {
            fortuneExpanded.add(f.Guid);
            desc.hidden = false;
        }
        return;
    }

    const delBtn = e.target.closest("[data-action='del-fortune']");
    if (delBtn) {
        const row = delBtn.closest(".fortune-row");
        const idx = Number(row.dataset.idx);
        const f = SAVE_STATE.json.FortuneSaveData[idx];
        if (!f) return;
        const db = DB.fortuneByGuid.get(f.Guid);
        if (!confirm(tf("Delete fortune \"{0}\"?", db ? tn(db.Name) : f.Guid))) return;
        SAVE_STATE.json.FortuneSaveData.splice(idx, 1);
        markDirty();
        renderFortunes();
    }
});

fortunesListEl.addEventListener("change", e => {
    if (!SAVE_STATE.json) return;
    const row = e.target.closest(".fortune-row");
    if (!row) return;
    const f = SAVE_STATE.json.FortuneSaveData[Number(row.dataset.idx)];
    if (!f) return;

    if (e.target.dataset.field === "fortune-level") {
        const v = Math.min(30, Math.max(1, Math.round(Number(e.target.value) || 1)));
        e.target.value = v;
        f.Level = v;
        markDirty();
    }
    if (e.target.dataset.field === "fortune-equip") {
        if (e.target.checked) {
            const slot = freeFortuneSlot();
            if (slot === -1) {
                e.target.checked = false;
                showToast(t("No free slots"), t("All 4 fortune slots are taken — unequip one of the equipped fortunes first."));
                return;
            }
            f.IsEquipped = true;
            f.EquippedSlotIndex = slot;
        } else {
            f.IsEquipped = false;
            f.EquippedSlotIndex = -1;
        }
        markDirty();
        renderFortunes();
    }
});

// steppers inside fortune rows (event from attributes.js body-delegate handles +/-; ensure change applies)
addFortuneBtnEl.addEventListener("click", () => {
    const existing = new Set((SAVE_STATE.json?.FortuneSaveData ?? []).map(f => f.Guid));
    openPicker({
        title: t("Add fortune"),
        items: DB.FORTUNES.filter(f => !existing.has(f.Guid)),
        showTypeFilter: false,
        onPick: guid => {
            SAVE_STATE.json.FortuneSaveData.push({
                Guid: guid,
                Level: 1,
                EquippedSlotIndex: -1,
                IsNew: false,
                IsEquipped: false,
            });
            markDirty();
            renderFortunes();
            const db = DB.fortuneByGuid.get(guid);
            showToast(t("Done"), tf("Added fortune: {0}", `<b>${escapeHtml(tn(db?.Name) ?? guid)}</b>`));
        },
    });
});
