// Load Character*.json (drop / file dialog) and download the edited save.
"use strict";

const dropZoneEl = document.getElementById("dropzone");
const fileInputEl = document.getElementById("file-input");
let pendingFile = null; // queued until databases are ready

dropZoneEl.addEventListener("click", () => fileInputEl.click());
dropZoneEl.addEventListener("dragover", e => {
    e.preventDefault();
    dropZoneEl.classList.add("drag");
});
dropZoneEl.addEventListener("dragleave", () => dropZoneEl.classList.remove("drag"));
dropZoneEl.addEventListener("drop", e => {
    e.preventDefault();
    dropZoneEl.classList.remove("drag");
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
});
fileInputEl.addEventListener("change", () => {
    const file = fileInputEl.files?.[0];
    if (file) handleFile(file);
    fileInputEl.value = "";
});

// Guard against losing unsaved edits.
window.addEventListener("beforeunload", e => {
    if (SAVE_STATE.dirty) {
        e.preventDefault();
        e.returnValue = "";
    }
});

async function handleFile(file) {
    if (!DB.ready) {
        pendingFile = file; // processed by main.js once DB loads
        return;
    }
    const text = await file.text();
    openSaveText(file.name, text);
}

function openSaveText(fileName, text) {
    let parsed;
    try {
        parsed = JSON.parse(text);
    } catch {
        showToast(t("Error"), t("The file is not valid JSON."));
        return;
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        showToast(t("Error"), t("A Character*.json object was expected."));
        return;
    }
    const looksLikeStash = "Items" in parsed && !("CharacterName" in parsed) && Object.keys(parsed).length <= 2;
    if (looksLikeStash) {
        showToast(t("Warning"), t("This looks like <b>ItemStash.json</b>. The editor works with character files: <b>Character0.json … Character5.json</b>."));
        return;
    }
    if (!Array.isArray(parsed.Items)) parsed.Items = [];
    if (!parsed.AttributesAndSkills || typeof parsed.AttributesAndSkills !== "object") parsed.AttributesAndSkills = {};
    if (!Array.isArray(parsed.FortuneSaveData)) parsed.FortuneSaveData = [];

    SAVE_STATE.json = parsed;
    SAVE_STATE.fileName = fileName;
    SAVE_STATE.dirty = false;

    document.getElementById("file-name").textContent = fileName;
    document.getElementById("download-btn").classList.remove("dirty");
    if (!/^Character\d+\.json$/i.test(fileName)) {
        showToast(t("Warning"), tf("Character files are usually named <b>Character0.json … Character5.json</b>, but this one is \"{0}\". The editor will continue — please double-check that this is the right file.", escapeHtml(fileName)));
    }

    document.getElementById("start-screen").hidden = true;
    document.getElementById("editor").hidden = false;

    if (typeof saveDraftNow === "function") saveDraftNow();
    renderAll();
}

function downloadSave() {
    if (!SAVE_STATE.json) return;
    const text = JSON.stringify(SAVE_STATE.json); // game saves are minified too
    const blob = new Blob([text], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = SAVE_STATE.fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    SAVE_STATE.dirty = false;
    document.getElementById("download-btn").classList.remove("dirty");
    showToast(t("Downloaded"), tf("Replace {0} in the game folder {1}. Close the game first and keep a copy of the original.", `<b>${escapeHtml(SAVE_STATE.fileName)}</b>`, `<span class="mono">…\\AppData\\LocalLow\\Burst2Flame Entertainment\\Stolen Realm</span>`), 8000);
}

function resetToStartScreen() {
    if (SAVE_STATE.dirty && !confirm(t("You have unsaved changes. Close the file anyway?"))) {
        return;
    }
    SAVE_STATE.json = null;
    SAVE_STATE.fileName = null;
    SAVE_STATE.dirty = false;
    if (typeof clearDraft === "function") clearDraft();
    document.getElementById("editor").hidden = true;
    document.getElementById("start-screen").hidden = false;
}
