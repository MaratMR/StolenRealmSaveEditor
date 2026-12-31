// Entry point: load bundled databases, wire the toolbar, render panels.
"use strict";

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
    statusEl.textContent = "Loading databases…";
    try {
        await loadDatabases();
        statusEl.textContent = `Databases: ${DB.ITEMS.length} items · ${DB.ITEMS_MODS.length} mods · ${DB.FORTUNES.length} fortunes`;
        if (pendingFile) {
            const f = pendingFile;
            pendingFile = null;
            handleFile(f);
        }
    } catch (err) {
        console.error(err);
        statusEl.textContent = "Databases failed to load — refresh the page.";
        showToast("Error", "Failed to load content/data/*.json. Open the site through a local server or GitHub Pages, not by double-clicking index.html.");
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
