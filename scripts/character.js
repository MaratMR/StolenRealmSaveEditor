// Top bar: character name, download and close buttons.
"use strict";

const characterNameEl = document.getElementById("character-name");
const downloadBtnEl = document.getElementById("download-btn");
const newFileBtnEl = document.getElementById("new-file-btn");

characterNameEl.addEventListener("input", () => {
    if (!SAVE_STATE.json) return;
    SAVE_STATE.json.CharacterName = characterNameEl.value;
    markDirty();
});

downloadBtnEl.addEventListener("click", downloadSave);
newFileBtnEl.addEventListener("click", resetToStartScreen);

function loadCharacterInfo() {
    characterNameEl.value = SAVE_STATE.json.CharacterName ?? "";
}
