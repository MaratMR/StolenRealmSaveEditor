// Equipped panel: 6 fixed slots (Weapon, Shield, Chest, Head, Ring, Amulet).
"use strict";

const equippedListEl = document.getElementById("equipped-list");

function equippedEntryForSlot(slot) {
    return (SAVE_STATE.json?.Items ?? []).find(i => i.EquippedSlotIndex === slot) ?? null;
}

// Put entry into the slot, moving any previous occupant back to inventory.
function equipEntry(entry, slot) {
    const items = SAVE_STATE.json.Items;
    const prev = items.find(i => i !== entry && i.EquippedSlotIndex === slot);
    if (prev) {
        prev.Equipped = false;
        prev.EquippedSlotIndex = -1;
    }
    entry.Equipped = true;
    entry.EquippedSlotIndex = slot;
    markDirty();
    renderInventory();
    renderEquipment();
}

function unequipEntry(entry) {
    entry.Equipped = false;
    entry.EquippedSlotIndex = -1;
    markDirty();
    renderInventory();
    renderEquipment();
}

const SLOT_ICON = {
    0: "content/sword.png",
    1: "content/shield.png",
    2: "content/chest.png",
    3: "content/head.png",
    4: "content/ring.png",
    5: "content/amulet.png",
};

function renderEquipment() {
    equippedListEl.innerHTML = "";
    for (let slot = 0; slot < 6; slot++) {
        const entry = equippedEntryForSlot(slot);
        const dbItem = entry ? DB.itemByGuid.get(entry.ItemGuid) : null;

        const row = document.createElement("div");
        row.className = "equipped-row";
        row.dataset.slot = String(slot);
        if (entry) row.draggable = true; // drag back to inventory to unequip

        const iconSrc = dbItem ? iconPathFor(dbItem) : SLOT_ICON[slot];
        let titleHtml;
        if (dbItem) {
            const { title, tier } = getItemTitle({ ...dbItem, ...entry });
            titleHtml = `<span class="item-title ${rarityClass(dbItem.Rarity)}">${escapeHtml(title)}${tier ? `<span class="tier-mark ${tier}">*</span>` : ""}</span>`;
        } else {
            titleHtml = `<span class="item-title empty-slot">${t("— empty —")}</span>`;
        }

        row.innerHTML = `
            <img class="item-icon" src="${iconSrc}" alt="">
            <div class="equipped-info">
                <div class="equipped-name">${titleHtml}</div>
                <div class="equipped-meta">${dbItem ? tf("Level {0}", Number(entry.ItemLevel) || 1) : t(SLOT_NAMES[slot])}</div>
            </div>
            <div class="row-actions">
                ${entry
                    ? `<button class="game-btn tiny" data-slot="${slot}" data-action="unequip">${t("Unequip")}</button>`
                    : ""}
                <button class="game-btn tiny" data-slot="${slot}" data-action="replace">${entry ? t("Replace") : t("Select")}</button>
            </div>`;
        equippedListEl.appendChild(row);
    }
}

equippedListEl.addEventListener("dragstart", e => {
    const row = e.target.closest(".equipped-row");
    if (!row || row.draggable !== true || !SAVE_STATE.json) return;
    dragCtx = { kind: "equipped", slot: Number(row.dataset.slot) };
    row.classList.add("dragging");
    inventoryListEl.classList.add("drop-target"); // pre-highlight inventory as drop zone
    try { e.dataTransfer.setData("text/plain", "sre-equipped"); } catch {}
    e.dataTransfer.effectAllowed = "move";
});
equippedListEl.addEventListener("dragend", e => {
    e.target.closest?.(".equipped-row")?.classList.remove("dragging");
    dragCtx = null;
    clearDropTargets();
});

function slotDropCompatible(slot) {
    if (!SAVE_STATE.json || !dragCtx) return false;
    if (dragCtx.kind === "inv") {
        const entry = entryAtIdx(dragCtx.idx);
        const db = entry && DB.itemByGuid.get(entry.ItemGuid);
        return !!db && db.ItemType === EQUIP_SLOT_TYPE[slot];
    }
    if (dragCtx.kind === "equipped") {
        return dragCtx.slot !== slot; // move item between slots (any type follows its slot)
    }
    return false;
}

function equipSlotDragOver(e) {
    const row = e.target.closest(".equipped-row");
    if (!row) return;
    const slot = Number(row.dataset.slot);
    row.classList.remove("drop-hot", "drop-no");
    if (!slotDropCompatible(slot)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    row.classList.add("drop-hot");
}

equippedListEl.addEventListener("dragover", equipSlotDragOver);
equippedListEl.addEventListener("dragleave", e => {
    e.target.closest?.(".equipped-row")?.classList.remove("drop-hot");
});
equippedListEl.addEventListener("drop", e => {
    const row = e.target.closest(".equipped-row");
    equippedListEl.querySelectorAll(".equipped-row").forEach(r => r.classList.remove("drop-hot"));
    if (!row || !SAVE_STATE.json || !dragCtx) return;
    const slot = Number(row.dataset.slot);
    if (!slotDropCompatible(slot)) {
        if (dragCtx.kind === "inv") {
            const entry = entryAtIdx(dragCtx.idx);
            const db = entry && DB.itemByGuid.get(entry.ItemGuid);
            if (db) showToast(t("Wrong slot"), tf("\"{0}\" cannot be equipped to {1}.", escapeHtml(tn(db.ItemName)), t(SLOT_NAMES[slot])));
        }
        return;
    }
    e.preventDefault();
    if (dragCtx.kind === "inv") {
        const entry = entryAtIdx(dragCtx.idx);
        dragCtx = null;
        if (entry) {
            equipEntry(entry, slot);
            showToast(t("Equipped"), tf("Moved to {0} slot.", t(SLOT_NAMES[slot])));
        }
    } else {
        dragCtx = null;
    }
});

equippedListEl.addEventListener("click", e => {
    const btn = e.target.closest("button[data-action]");
    if (!btn || !SAVE_STATE.json) return;
    const slot = Number(btn.dataset.slot);

    if (btn.dataset.action === "unequip") {
        const entry = equippedEntryForSlot(slot);
        if (entry) unequipEntry(entry);
        return;
    }

    if (btn.dataset.action === "replace") {
        const wantedType = EQUIP_SLOT_TYPE[slot];
        openPicker({
            title: tf("Add item: {0}", t(SLOT_NAMES[slot])),
            items: DB.ITEMS.filter(i => i.ItemType === wantedType),
            showTypeFilter: false,
            onPick: guid => {
                const entry = addInventoryItem(guid, { equipToSlot: slot });
                if (entry) showToast(t("Done"), t("Item equipped."));
            },
        });
    }
});
