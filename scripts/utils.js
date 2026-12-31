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


async function getSpreadsSheetsData(url) {
    const csv = await (await fetch(url)).text();

    const [headerLine, ...lines] = csv.trim().split('\n');
    const headers = headerLine.split(',');

    return lines.map(l => {
        const cols = l.split(',');
        return Object.fromEntries(headers.map((h, i) => [h.trim(), cols[i]]));
    });
}



function syncInventoryHeight() {
    const equipped  = document.querySelector('#equipped-frame');
    const inventory = document.querySelector('#inventory-frame');
    if (!equipped || !inventory) return;

    inventory.style.minHeight = '0';
    const h = equipped.offsetHeight;
    inventory.style.minHeight = h + 'px';
}


window.addEventListener('load', syncInventoryHeight);
window.addEventListener('resize', syncInventoryHeight);

const accordion = document.getElementById('accordionEquipped');
accordion?.addEventListener('shown.bs.collapse', syncInventoryHeight);
accordion?.addEventListener('hidden.bs.collapse', syncInventoryHeight);
