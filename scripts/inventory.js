// Inventory panel: filter/search/sort, item rows with game-style descriptions,
// per-item editors (stacks, level, mods, equip, delete) and "Add item".
"use strict";

const inventoryListEl = document.getElementById("inventory-list");
const typeFiltersEl = document.getElementById("type-filters");
const invSearchEl = document.getElementById("inv-search");
const invSortEl = document.getElementById("inv-sort");
const addItemBtnEl = document.getElementById("add-item-btn");
const invCountEl = document.getElementById("inv-count");

const INV_STATE = { type: "all", search: "", sort: "recent" };
const nameCollator = new Intl.Collator("en", { sensitivity: "base" });

const uidMap = new WeakMap();
let uidCounter = 0;
function uidOf(obj) {
    if (!uidMap.has(obj)) uidMap.set(obj, ++uidCounter);
    return uidMap.get(obj);
}
const expanded = new Set();

function rebuildTypeFilters() {
    typeFiltersEl.innerHTML = "";
    const mkBtn = (label, type, title) => {
        const b = document.createElement("button");
        b.className = "type-chip";
        b.dataset.type = type;
        b.title = title ? t(title) : "";
        b.innerHTML = label;
        b.addEventListener("click", () => {
            INV_STATE.type = type;
            typeFiltersEl.querySelectorAll(".type-chip").forEach(x => x.classList.toggle("active", x === b));
            renderInventory();
        });
        typeFiltersEl.appendChild(b);
    };
    mkBtn("✕", "all", "All items");
    for (const [type, name] of ITEM_TYPE_NAMES.entries()) {
        mkBtn(`<img src="${iconPathFor({ ItemType: type, ItemName: "" })}" alt="${escapeHtml(t(name))}" title="${escapeHtml(t(name))}">`, String(type), name);
    }
    typeFiltersEl.querySelectorAll(".type-chip").forEach(x => x.classList.toggle("active", x.dataset.type === String(INV_STATE.type)));
}

function initInventoryToolbar() {
    rebuildTypeFilters();

    invSearchEl.addEventListener("input", () => {
        INV_STATE.search = invSearchEl.value;
        renderInventory();
    });
    invSortEl.addEventListener("change", () => {
        INV_STATE.sort = invSortEl.value;
        renderInventory();
    });
    addItemBtnEl.addEventListener("click", () => {
        openPicker({
            title: t("Add item to inventory"),
            items: DB.ITEMS,
            showTypeFilter: true,
            onPick: guid => addInventoryItem(guid),
        });
    });
}

function invEntryRows() {
    // entries with their index in save.Items
    return (SAVE_STATE.json?.Items ?? [])
        .map((entry, idx) => ({ entry, idx }))
        .filter(({ entry }) => !entry.Equipped && (entry.EquippedSlotIndex ?? -1) === -1);
}

function inventoryEntries() {
    let rows = invEntryRows();

    const withDb = rows.map(r => ({ ...r, db: DB.itemByGuid.get(r.entry.ItemGuid) ?? null }));
    rows = withDb.filter(r => r.db === null || INV_STATE.type === "all" || String(r.db.ItemType) === String(INV_STATE.type));

    const q = INV_STATE.search.trim().toLowerCase();
    if (q) {
        rows = rows.filter(r => {
            const name = r.db ? getItemTitle({ ...r.db, ...r.entry }).title : r.entry.ItemGuid;
            const raw = r.db ? (r.db.ItemName ?? "") : r.entry.ItemGuid;
            return name.toLowerCase().includes(q) || raw.toLowerCase().includes(q);
        });
    }

    const cmp = {
        recent: (a, b) => parseGameTimeString(b.entry.TimeAcquiredString) - parseGameTimeString(a.entry.TimeAcquiredString),
        rarity: (a, b) => (b.db?.Rarity ?? -1) - (a.db?.Rarity ?? -1) || nameCollator.compare(a.db?.ItemName ?? "", b.db?.ItemName ?? ""),
        level: (a, b) => (Number(b.entry.ItemLevel) || 0) - (Number(a.entry.ItemLevel) || 0),
        name: (a, b) => nameCollator.compare(a.db?.ItemName ?? "\uffff", b.db?.ItemName ?? "\uffff"),
    }[INV_STATE.sort] ?? ((a, b) => 0);
    rows.sort(cmp);
    return rows;
}

function renderInventory() {
    const scrollEl = inventoryListEl.closest(".scroll-area");
    const keepScroll = scrollEl?.scrollTop ?? 0;

    const rows = inventoryEntries();
    invCountEl.textContent = `${rows.length} / ${(SAVE_STATE.json?.Items ?? []).length}`;

    inventoryListEl.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (const { entry, idx, db } of rows) {
        frag.appendChild(renderItemRow(entry, idx, db));
    }
    inventoryListEl.appendChild(frag);
    if (scrollEl) scrollEl.scrollTop = keepScroll;
}

function renderItemRow(entry, idx, db) {
    const row = document.createElement("div");
    row.className = "item-row";
    row.dataset.idx = String(idx);

    const isUnknown = db === null;
    const merged = db ? { ...db, ...entry } : null;
    const { title, tier } = merged ? getItemTitle(merged) : { title: escapeHtml(tf("Unknown ({0}…)", String(entry.ItemGuid).slice(0, 8))), tier: null };
    const icon = iconPathFor(db);
    const stacks = Number(entry.NumStacks) || 1;
    const level = Number(entry.ItemLevel) || 1;
    const open = expanded.has(uidOf(entry));

    row.innerHTML = `
        <button type="button" class="item-head${open ? " open" : ""}" draggable="true">
            <img class="item-icon" src="${icon}" alt="">
            <span class="item-title ${isUnknown ? "rarity-unknown" : rarityClass(db.Rarity)}">${escapeHtml(title)}${tier ? `<span class="tier-mark ${tier}">*</span>` : ""}${stacks > 1 ? ` (${stacks})` : ""}</span>
            <span class="chev">▾</span>
        </button>
        <div class="item-detail"${open ? "" : " hidden"}></div>`;

    if (open) {
        row.querySelector(".item-detail").appendChild(buildItemDetail(entry, db, stacks, level));
    }
    return row;
}

function buildItemDetail(entry, db, stacks, level) {
    const box = document.createElement("div");
    let descHtml = "";

    if (db) {
        const statLines = [];
        const push = (label, v) => { if (Number(v)) statLines.push(`<div class="stat-row">${label}: <b>${Number(v)}</b></div>`); };
        push(t("Might"), db.Might); push(t("Dexterity"), db.Dexterity); push(t("Intelligence"), db.Intelligence);
        push(t("Vitality"), db.Vitality); push(t("Reflex"), db.Reflex);
        push(t("Armor"), db.ArmorRatio); push(t("Shield Armor"), db.ArmorRatioShield);
        push(t("Magic Armor"), db.MagicArmorRatio); push(t("Magic Armor (shield)"), db.MagicArmorRatioShield);

        descHtml += `<div class="desc-head ${rarityClass(db.Rarity)}">${t(RARITY_NAMES[db.Rarity] ?? "")} · ${t(ITEM_TYPE_NAMES[db.ItemType] ?? "")}</div>`;
        if (db.ScaledStats) descHtml += `<div class="desc-scaled">${gameTextToHtml(db.ScaledStats)}</div>`;
        if (statLines.length) descHtml += `<div class="desc-stats">${statLines.join("")}</div>`;
        if (db.OptionalDescription) descHtml += `<div class="desc-optional">${gameTextToHtml(db.OptionalDescription)}</div>`;
    } else {
        descHtml += `<div class="desc-unknown">${tf("⚠ Item with GUID {0} was not found in the database. It will be saved unchanged.", `<span class="mono">${escapeHtml(entry.ItemGuid)}</span>`)}</div>`;
    }

    const modChips = (entry.ItemModIDs ?? []).map(guid => {
        const mod = DB.modByGuid.get(guid);
        const name = mod ? `${t(MOD_TYPE_NAMES[mod.ItemModType] ?? "?")}: ${tn(mod.Name)}` : `? ${String(guid).slice(0, 8)}`;
        const desc = mod ? `<div class="mod-desc">${gameTextToHtml(mod.Description)}</div>` : "";
        return `<div class="mod-chip"><span>${escapeHtml(name)}</span>${desc}<button class="chip-x" data-action="del-mod" data-mod="${guid}" title="${t("Remove mod")}">✕</button></div>`;
    }).join("");

    const equipable = db && slotForItemType(db.ItemType) !== -1;
    box.innerHTML = `
        <div class="item-desc">${descHtml}</div>
        <div class="editor-fields">
            <label class="field-label">${t("Stacks")}
                <span class="stepper">
                    <button type="button" class="dec-btn">−</button>
                    <input type="number" min="1" max="999" step="1" data-field="stacks" value="${stacks}">
                    <button type="button" class="inc-btn">+</button>
                </span>
            </label>
            <label class="field-label">${t("Item level")}
                <span class="stepper">
                    <button type="button" class="dec-btn">−</button>
                    <input type="number" min="1" max="50" step="1" data-field="level" value="${level}">
                    <button type="button" class="inc-btn">+</button>
                </span>
            </label>
        </div>
        <div class="editor-mods">
            <div class="mods-chips">${modChips || `<span class="muted">${t("No mods")}</span>`}</div>
            <button type="button" class="game-btn tiny" data-action="add-mod" ${db ? "" : "disabled"}>${t("+ Mod")}</button>
        </div>
        <div class="row-actions">
            ${equipable ? `<button type="button" class="game-btn" data-action="equip">${t("Equip")}</button>` : ""}
            <button type="button" class="game-btn danger" data-action="delete">${t("Delete item")}</button>
        </div>`;
    return box;
}

// ---- structural operations ----

function addInventoryItem(guid, { equipToSlot = null } = {}) {
    const entry = makeNewItemEntry(guid, characterLevel(), existingHardcoreSetting());
    SAVE_STATE.json.Items.push(entry);
    if (equipToSlot !== null) {
        equipEntry(entry, equipToSlot);
        return entry;
    }
    markDirty();
    renderInventory();
    const db = DB.itemByGuid.get(guid);
    showToast(t("Done"), tf("Added to inventory: {0}", `<b>${escapeHtml(tn(db?.ItemName) ?? guid)}</b>`));
    return entry;
}

function entryAtIdx(idx) {
    return SAVE_STATE.json?.Items?.[idx] ?? null;
}

// ---- events ----
inventoryListEl.addEventListener("click", e => {
    if (!SAVE_STATE.json) return;

    const head = e.target.closest(".item-head");
    if (head && !e.target.closest("button[data-action], input, .chip-x")) {
        const row = head.closest(".item-row");
        const entry = entryAtIdx(Number(row.dataset.idx));
        if (!entry) return;
        const uid = uidOf(entry);
        const detail = row.querySelector(".item-detail");
        if (expanded.has(uid)) {
            expanded.delete(uid);
            head.classList.remove("open");
            detail.hidden = true;
            detail.innerHTML = "";
        } else {
            expanded.add(uid);
            head.classList.add("open");
            detail.hidden = false;
            detail.innerHTML = "";
            const db = DB.itemByGuid.get(entry.ItemGuid) ?? null;
            detail.appendChild(buildItemDetail(entry, db, Number(entry.NumStacks) || 1, Number(entry.ItemLevel) || 1));
        }
        return;
    }

    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const row = btn.closest(".item-row");
    const entry = entryAtIdx(Number(row.dataset.idx));
    if (!entry) return;

    switch (btn.dataset.action) {
        case "equip": {
            const db = DB.itemByGuid.get(entry.ItemGuid);
            const slot = db ? slotForItemType(db.ItemType) : -1;
            if (slot === -1) { showToast(t("Cannot equip"), t("This item type cannot be equipped.")); break; }
            equipEntry(entry, slot);
            break;
        }
        case "delete": {
            if (!confirm(t("Delete this item from the save?"))) break;
            const items = SAVE_STATE.json.Items;
            items.splice(Number(row.dataset.idx), 1);
            markDirty();
            renderInventory();
            renderEquipment();
            break;
        }
        case "add-mod": {
            openPicker({
                title: t("Add mod to item"),
                items: DB.ITEMS_MODS,
                showTypeFilter: false,
                onPick: guid => {
                    entry.ItemModIDs ??= [];
                    if (entry.ItemModIDs.includes(guid)) {
                        const m = DB.modByGuid.get(guid);
                        showToast(t("Already there"), tf("Mod \"{0}\" is already on this item.", escapeHtml(tn(m?.Name) ?? guid)));
                        return;
                    }
                    entry.ItemModIDs.push(guid);
                    markDirty();
                    renderInventory();
                },
            });
            break;
        }
        case "del-mod": {
            entry.ItemModIDs = (entry.ItemModIDs ?? []).filter(g => g !== btn.dataset.mod);
            markDirty();
            renderInventory();
            break;
        }
    }
});

inventoryListEl.addEventListener("change", e => {
    const input = e.target.closest("input[data-field]");
    if (!input || !SAVE_STATE.json) return;
    const entry = entryAtIdx(Number(input.closest(".item-row").dataset.idx));
    if (!entry) return;
    const min = Number(input.min) || 1;
    const max = Number(input.max) || 999;
    const v = Math.min(max, Math.max(min, Math.round(Number(input.value) || min)));
    input.value = v;
    if (input.dataset.field === "stacks") entry.NumStacks = v;
    if (input.dataset.field === "level") entry.ItemLevel = v;
    markDirty();
    renderInventory();
});

// ---- drag & drop: inventory items are draggable sources ----
inventoryListEl.addEventListener("dragstart", e => {
    const head = e.target.closest(".item-head");
    if (!head || !SAVE_STATE.json) return;
    const row = head.closest(".item-row");
    dragCtx = { kind: "inv", idx: Number(row.dataset.idx) };
    head.classList.add("dragging");
    // pre-highlight the equipped slot this item fits
    const entry = entryAtIdx(dragCtx.idx);
    const db = entry && DB.itemByGuid.get(entry.ItemGuid);
    const slot = db ? slotForItemType(db.ItemType) : -1;
    if (slot !== -1) {
        document.querySelector(`#equipped-list .equipped-row[data-slot="${slot}"]`)?.classList.add("drop-target");
    }
    try { e.dataTransfer.setData("text/plain", "sre-item"); } catch {}
    e.dataTransfer.effectAllowed = "move";
});
inventoryListEl.addEventListener("dragend", e => {
    e.target.closest?.(".item-head")?.classList.remove("dragging");
    dragCtx = null;
    clearDropTargets();
});

// dropping an equipped item here unequips it back to inventory
const invScrollEl = document.querySelector("#inventory-panel .scroll-area");
invScrollEl?.addEventListener("dragover", e => {
    if (dragCtx?.kind === "equipped") {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        inventoryListEl.classList.add("drop-hot");
    }
});
invScrollEl?.addEventListener("dragleave", () => inventoryListEl.classList.remove("drop-hot"));
invScrollEl?.addEventListener("drop", e => {
    inventoryListEl.classList.remove("drop-hot");
    if (dragCtx?.kind !== "equipped" || !SAVE_STATE.json) return;
    e.preventDefault();
    const entry = equippedEntryForSlot(dragCtx.slot);
    dragCtx = null;
    if (entry) {
        unequipEntry(entry);
        showToast(t("Unequipped"), t("Item moved back to inventory."));
    }
});
