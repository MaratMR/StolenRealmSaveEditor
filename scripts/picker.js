// Generic picker dialog (items / mods / fortunes) with search and optional type filter.
"use strict";

const pickerModalEl = document.getElementById("picker-modal");
const pickerTitleEl = pickerModalEl.querySelector(".picker-title");
const pickerSearchEl = pickerModalEl.querySelector(".picker-search");
const pickerTypesEl = pickerModalEl.querySelector(".picker-types");
const pickerListEl = pickerModalEl.querySelector(".picker-list");

let pickerState = null;

// openPicker({ title, items: DB item objects | {Guid,Name,...}[] , showTypeFilter, onPick(guid) })
function openPicker({ title, items, showTypeFilter = false, onPick }) {
    pickerState = { items, onPick, type: "all", search: "" };
    pickerTitleEl.textContent = title;
    pickerSearchEl.value = "";
    pickerState.type = "all";

    pickerTypesEl.innerHTML = "";
    if (showTypeFilter) {
        const mk = (label, type) => {
            const b = document.createElement("button");
            b.className = "type-chip";
            b.dataset.type = type;
            b.innerHTML = label;
            b.addEventListener("click", () => {
                pickerState.type = type;
                pickerTypesEl.querySelectorAll(".type-chip").forEach(x => x.classList.toggle("active", x === b));
                renderPickerList();
            });
            pickerTypesEl.appendChild(b);
        };
        mk(t("All"), "all");
        for (const [type, name] of ITEM_TYPE_NAMES.entries()) {
            const icon = iconPathFor({ ItemType: type, ItemName: "" });
            mk(`<img src="${icon}" alt="${escapeHtml(t(name))}" title="${escapeHtml(t(name))}">`, type);
        }
        pickerTypesEl.querySelector(".type-chip").classList.add("active");
    }

    renderPickerList();
    pickerModalEl.hidden = false;
    pickerSearchEl.focus();
}

function closePicker() {
    pickerModalEl.hidden = true;
    pickerState = null;
}

function renderPickerList() {
    if (!pickerState) return;
    const { items, type, search } = pickerState;
    const q = search.trim().toLowerCase();

    let visible = items.filter(i =>
        (type === "all" || String(i.ItemType) === String(type)) &&
        (!q || (i.ItemName ?? i.Name ?? "").toLowerCase().includes(q)
            || tn(i.ItemName ?? i.Name ?? "").toLowerCase().includes(q)));

    const CAP = 400;
    const total = visible.length;
    visible = visible.slice(0, CAP);

    pickerListEl.innerHTML = "";
    for (const item of visible) {
        const isDbItem = "ItemName" in item;
        const btn = document.createElement("button");
        btn.className = "picker-row";
        const { title, tier } = getItemTitle(isDbItem ? item : { ItemName: item.Name, ItemModIDs: [] });
        const icon = isDbItem ? iconPathFor(item) : "content/commodity.png";
        const meta = isDbItem
            ? `${t(RARITY_NAMES[item.Rarity] ?? "")} · ${t(ITEM_TYPE_NAMES[item.ItemType] ?? "")}`
            : (item.Rarity !== undefined ? t(RARITY_NAMES[item.Rarity] ?? "") : "");
        btn.innerHTML = `
            <img class="item-icon" src="${icon}" alt="">
            <span class="item-title ${isDbItem ? rarityClass(item.Rarity) : rarityClass(item.Rarity)}">${escapeHtml(title)}${tier ? `<span class="tier-mark ${tier}">*</span>` : ""}</span>
            <span class="picker-meta">${escapeHtml(meta)}</span>`;
        btn.addEventListener("click", () => {
            const cb = pickerState.onPick;
            closePicker();
            cb(item.Guid);
        });
        pickerListEl.appendChild(btn);
    }

    if (total > CAP) {
        const note = document.createElement("div");
        note.className = "picker-note";
        note.textContent = tf("Showing the first {0} of {1}. Narrow your search.", CAP, total);
        pickerListEl.appendChild(note);
    }
    if (!total) {
        const note = document.createElement("div");
        note.className = "picker-note";
        note.textContent = t("Nothing found.");
        pickerListEl.appendChild(note);
    }
}

pickerSearchEl.addEventListener("input", () => {
    if (pickerState) pickerState.search = pickerSearchEl.value;
    renderPickerList();
});
pickerModalEl.querySelector(".picker-close").addEventListener("click", closePicker);
pickerModalEl.addEventListener("click", e => { if (e.target === pickerModalEl) closePicker(); });
document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !pickerModalEl.hidden) closePicker();
});
