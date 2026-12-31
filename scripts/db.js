// Game databases (bundled JSON, see tools/build_data.py) + item naming/icon/color rules.
"use strict";

const DB = {
    ITEMS: [],
    ITEMS_MODS: [],
    FORTUNES: [],
    SKILLS: [],
    CHARACTER_ATTRIBUTES: [],
    itemByGuid: new Map(),
    modByGuid: new Map(),
    fortuneByGuid: new Map(),
    ready: false,
};

function loadDatabases() {
    const src = window.SRSE_DB; // bundled by content/data/database.gen.js — works on file:// too
    if (!src) {
        showToast("Error", "Game databases failed to load (SRSE_DB is missing). Check that <b>content/data/database.gen.js</b> is present next to index.html.");
        return;
    }
    DB.ITEMS = src.ITEMS;
    DB.ITEMS_MODS = src.ITEMS_MODS;
    DB.FORTUNES = src.FORTUNES;
    DB.SKILLS = src.SKILLS;
    DB.CHARACTER_ATTRIBUTES = src.CHARACTER_ATTRIBUTES;
    DB.itemByGuid = new Map(DB.ITEMS.map(x => [x.Guid, x]));
    DB.modByGuid = new Map(DB.ITEMS_MODS.map(x => [x.Guid, x]));
    DB.fortuneByGuid = new Map(DB.FORTUNES.map(x => [x.Guid, x]));
    DB.ready = true;
}

// --- GUIDs of editable character attributes (Names in character_attributes.json) ---
const MIGHT_GUID = "8e292abd-54a8-4696-b653-1b11ec6f757a";
const DEXTERITY_GUID = "a62aab5a-db9f-45be-a243-2ab12a7c80db";
const VITALITY_GUID = "8df0518e-40fa-4e46-836a-a19b95968a18";
const INTELLIGENCE_GUID = "aeba5152-14a9-42ca-b90b-26eafd7a4a04";
const REFLEX_GUID = "d19f1e26-3c80-4b4c-a9bf-214246d62ee1";
const GOLD_GUID = "a5e48cda-0f20-405e-956d-457c08e1b965";

// --- enums (ItemType / ItemQuality / ItemModType as in game) ---
const ITEM_TYPE_NAMES = ["Weapon", "Shield", "Head", "Armor", "Ring", "Amulet", "Consumable", "Material", "Tool", "Commodity"];
const RARITY_NAMES = ["Common", "Uncommon", "Rare", "Legendary", "Mythic"];
const MOD_TYPE_NAMES = ["Prefix", "Suffix", "Endgame"];
const EQUIP_SLOT_TYPE = { 0: 0, 1: 1, 2: 3, 3: 2, 4: 4, 5: 5 }; // slot -> ItemType
const SLOT_NAMES = ["Weapon", "Shield", "Chest", "Head", "Ring", "Amulet"];

function slotForItemType(itemType) {
    for (const [slot, type] of Object.entries(EQUIP_SLOT_TYPE)) {
        if (type === itemType) return Number(slot);
    }
    return -1;
}

function tierColor(modGuid) {
    if (modGuid === "a50cd964-536e-4fab-ad51-e4fe47e0f94f") return "tier1";
    if (modGuid === "0ea9a23e-a6e2-4846-b2a5-3c95ee6832a8") return "tier2";
    if (modGuid === "d4054a7e-c0fc-423b-8a43-4945d93774b1") return "tier3";
    return "tierX";
}

function getItemTitle(entry) {
    // entry = {ItemName, ItemModIDs?, NumStacks?} merged view over DB item + save data
    let title = tn(entry.ItemName ?? "Unknown item");
    let tier = null;

    const mods = (entry.ItemModIDs ?? [])
        .map(g => DB.modByGuid.get(g))
        .filter(Boolean)
        .sort((a, b) => a.ItemModType - b.ItemModType);

    for (const mod of mods) {
        switch (mod.ItemModType) {
            case 0: title = `${tn(mod.Name)} ${title}`; break;
            case 1: {
                const pretext = mod.SuffixPretext || "of";
                const ptr = tn(pretext);
                title = (ptr === pretext && SRSE_LANG !== "en")
                    ? `${title} ${tn(mod.Name)}`      // no translated pretext: "Chainmail Огонь"
                    : `${title} ${ptr} ${tn(mod.Name)}`;
                break;
            }
            case 2: tier = tierColor(mod.Guid); break;
        }
    }
    return { title, tier };
}

function iconPathFor(item) {
    if (!item) return "content/commodity.png";
    const type = item.ItemType;
    switch (type) {
        case 1: return "content/shield.png";
        case 2: return "content/head.png";
        case 3: return "content/chest.png";
        case 4: return "content/ring.png";
        case 5: return "content/amulet.png";
        case 6: return "content/consumable.png";
        case 7: return "content/material.png";
        case 8: return "content/melee.png";
        case 9: return "content/commodity.png";
        case 0: return WEAPON_ICONS[(item.EquipmentType || "").replace(/_(1H|2H)$/, "")] || weaponIconByName(item.ItemName);
        default: return "content/commodity.png";
    }
}

// authoritative weapon kinds (ItemInfo.EquipmentType, merged from the live tables)
const WEAPON_ICONS = {
    Sword: "content/sword.png",
    Axe: "content/axe.png",
    Bow: "content/bow.png",
    Gun: "content/gun.png",
    Mace: "content/hammer.png",
    Polearm: "content/spear.png",
    Staff: "content/staff.png",
    Wand: "content/wand.png",
    FistWeapon: "content/fist.png",
    Unarmed: "content/fist.png",
};

function weaponIconByName(name) {
    const n = (name ?? "").toLowerCase();
    if (/bow|crossbow/.test(n)) return "content/bow.png";
    if (/wand/.test(n)) return "content/wand.png";
    if (/staff|cane|rod|scept/.test(n)) return "content/staff.png";
    if (/spear|pike|lance|halberd|javelin/.test(n)) return "content/spear.png";
    if (/axe/.test(n)) return "content/axe.png";
    if (/hammer|maul|pickaxe/.test(n)) return "content/hammer.png";
    if (/gun|pistol|musket|rifle/.test(n)) return "content/gun.png";
    if (/mace|club|flail/.test(n)) return "content/melee.png";
    return "content/sword.png";
}

function rarityClass(rarity) {
    return `rarity-${Number.isFinite(rarity) ? rarity : "unknown"}`;
}
