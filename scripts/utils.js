"use strict";

const numberFields = document.querySelectorAll('input[type=number]');
numberFields.forEach(el =>
    el.addEventListener('input', () => {
        if (!el.value) {
            return;
        }

        const min = el.min !== '' ? parseFloat(el.min) : -Infinity;
        const max = el.max !== '' ? parseFloat(el.max) : Infinity;
        let v = parseFloat(el.value);
        if (!Number.isNaN(v)) {
            if (v < min) v = min;
            if (v > max) v = max;
            el.value = v;
        }
    })
);

numberFields.forEach(el => el.addEventListener('change', () => {
    if (el.value) {
        return;
    }

    const min = el.min !== '' ? parseFloat(el.min) : -Infinity;
    if (!min) {
        return;
    }

    el.value = min;
}));

function escapeHtml(s) {
    return String(s ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

// Game DB descriptions use mini-markup: <br/>, <i>, <color=#...>.
// Escape everything, then selectively re-allow line breaks and italics.
function gameTextToHtml(s) {
    let html = escapeHtml(s)
        .replaceAll("&lt;br/&gt;", "<br>")
        .replaceAll("&lt;br&gt;", "<br>")
        .replaceAll("&lt;i&gt;", "<i>")
        .replaceAll("&lt;/i&gt;", "</i>");
    html = html.replace(/&lt;\/?[a-zA-Z][^&]*?&gt;/g, "");
    return html;
}

function parseGameTimeString(s) {
    if (!s) return 0;
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2})$/.exec(String(s).trim());
    if (!m) return 0;
    return new Date(+m[3], +m[1] - 1, +m[2], +m[4], +m[5], +m[6]).getTime();
}
