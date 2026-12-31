// Auto-save the last edited save into localStorage so a page reload (crash,
// lost connection, accidental F5) never discards in-progress work.
// The draft is replaced whenever a save is opened and cleared on "Close file"
// or "Discard".
"use strict";

const SRSE_DRAFT_KEY = ["srse", "draft", "v1"].join("-");
let draftTimer = 0;

function saveDraftNow() {
    if (!SAVE_STATE.json || !SAVE_STATE.fileName) return;
    try {
        localStorage.setItem(SRSE_DRAFT_KEY, JSON.stringify({
            name: SAVE_STATE.fileName,
            text: JSON.stringify(SAVE_STATE.json),
            at: Date.now(),
        }));
    } catch { /* private mode or quota exceeded: autosave silently off */ }
}

function scheduleDraftSave() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraftNow, 400);
}

function clearDraft() {
    clearTimeout(draftTimer);
    try { localStorage.removeItem(SRSE_DRAFT_KEY); } catch { /* ignore */ }
}

function getDraft() {
    try {
        const raw = localStorage.getItem(SRSE_DRAFT_KEY);
        if (!raw) return null;
        const d = JSON.parse(raw);
        if (!d || typeof d.text !== "string" || typeof d.name !== "string") return null;
        return d;
    } catch {
        return null;
    }
}

// Flush pending debounce right before the page goes away.
window.addEventListener("beforeunload", () => {
    if (SAVE_STATE.dirty) saveDraftNow();
});

function showDraftPrompt() {
    const banner = document.getElementById("draft-banner");
    if (!banner) return;
    if (SAVE_STATE.json) { banner.hidden = true; return; } // a file is already open
    const draft = getDraft();
    if (!draft) { banner.hidden = true; return; }
    document.getElementById("draft-file").textContent = draft.name;
    document.getElementById("draft-date").textContent = draft.at ? new Date(draft.at).toLocaleString() : "";
    banner.hidden = false;
}

// Banner buttons: handled here (not on document — the banner stops
// propagation so clicks never reach the drop zone's file picker).
(() => {
    const banner = document.getElementById("draft-banner");
    if (!banner) return;
    banner.addEventListener("click", e => {
        e.stopPropagation();
        if (e.target.closest("#draft-restore")) {
            const draft = getDraft();
            banner.hidden = true;
            if (draft && DB.ready) openSaveText(draft.name, draft.text);
            return;
        }
        if (e.target.closest("#draft-discard")) {
            clearDraft();
            banner.hidden = true;
        }
    });
})();
