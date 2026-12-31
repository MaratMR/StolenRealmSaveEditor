// Entry point: load bundled databases, wire the toolbar, render panels.
"use strict";

function rerenderAllForLanguage() {
    rebuildTypeFilters();
    const statusEl = document.getElementById("db-status");
    if (statusEl && DB.ready) {
        statusEl.textContent = tf("Databases: {0} items · {1} mods · {2} fortunes", DB.ITEMS.length, DB.ITEMS_MODS.length, DB.FORTUNES.length);
    }
    if (SAVE_STATE.json) renderAll();
}

function renderAll() {
    loadCharacterInfo();
    loadAttributes();
    renderInventory();
    renderEquipment();
    renderFortunes();
}

async function boot() {
    initAttributesPanel();
    initInventoryToolbar();

    const statusEl = document.getElementById("db-status");
    statusEl.textContent = t("Loading databases…");
    try {
        await loadDatabases();
        statusEl.textContent = tf("Databases: {0} items · {1} mods · {2} fortunes", DB.ITEMS.length, DB.ITEMS_MODS.length, DB.FORTUNES.length);
        if (pendingFile) {
            const f = pendingFile;
            pendingFile = null;
            handleFile(f);
        } else if (typeof showDraftPrompt === "function") {
            showDraftPrompt();
        }
    } catch (err) {
        console.error(err);
        statusEl.textContent = t("Databases failed to load — refresh the page.");
        showToast(t("Error"), t("Failed to load content/data/*.json. Open the site through a local server or GitHub Pages, not by double-clicking index.html."));
    }
}

// Test/automation hooks.
window.__SRSE = {
    state: SAVE_STATE,
    db: DB,
    openSaveText,
    serialize: () => (SAVE_STATE.json ? JSON.stringify(SAVE_STATE.json) : null),
    addInventoryItem,
    equipEntry,
    unequipEntry,
    renderAll,
};

boot();
