"use strict";

// Lightweight toast: showToast("Title", "message with <b>html</b>", timeoutMs)
let toastTimer = null;

function showToast(title, msg, timeoutMs = 4200) {
    const root = document.getElementById("toast-root");
    root.innerHTML = `
        <div class="toast-box">
            <div class="toast-title">${escapeHtml(title)}</div>
            <div class="toast-msg">${msg}</div>
        </div>`;
    root.hidden = false;
    clearTimeout(toastTimer);
    if (timeoutMs > 0) {
        toastTimer = setTimeout(() => { root.hidden = true; }, timeoutMs);
    }
}
