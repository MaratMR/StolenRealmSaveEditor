async function loadAddItemAccordion() {
    const parentEl = document.querySelector('#accordionAddItem');
    if (!parentEl) {
        return;
    }

    parentEl.innerHTML = '';

    ITEMS.forEach(data => {
        const itemEl = addInventoryItemEl(parentEl, emptyItemEl, data);
        const btn = itemEl.querySelector('.select-item-btn');
        
        btn.hidden = false;
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();

            closeAddItemOffcanvas();
            addInventoryItemEl(inventoryParentEl, emptyItemEl, data, null, null, true);
        });
    });
}

function closeAddItemOffcanvas() {
    const offcanvasEl = document.getElementById('addItemCanvas');
    if (!offcanvasEl) return;

    const offcanvas = bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl);
    offcanvas.hide();
}
