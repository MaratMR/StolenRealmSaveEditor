const equippedParentEl = document.querySelector("#accordionEquipped");

function loadEquipped() {
    const equippedItems = MAIN_JSON.Items.filter(x => x.EquippedSlotIndex !== -1);
    
    const weaponSavedData = equippedItems.filter(x => x.EquippedSlotIndex === 0)[0];
    addEquippedItem(getReadableItem(weaponSavedData), 'weapon', 'content/sword.png');
    
    const shieldSavedData = equippedItems.filter(x => x.EquippedSlotIndex === 1)[0];
    addEquippedItem(getReadableItem(shieldSavedData), 'shield', 'content/shield.png');
    
    const chestSavedData = equippedItems.filter(x => x.EquippedSlotIndex === 2)[0];
    addEquippedItem(getReadableItem(chestSavedData), 'chest', 'content/chest.png');

    const helmSavedData = equippedItems.filter(x => x.EquippedSlotIndex === 3)[0];
    addEquippedItem(getReadableItem(helmSavedData), 'helm', 'content/head.png');
    
    const ringSavedData = equippedItems.filter(x => x.EquippedSlotIndex === 4)[0];
    addEquippedItem(getReadableItem(ringSavedData), 'ring', 'content/ring.png');
    
    const amuletSavedData = equippedItems.filter(x => x.EquippedSlotIndex === 5)[0];
    addEquippedItem(getReadableItem(amuletSavedData), 'neck-place', 'content/amulet.png');
}

function addEquippedItem(data, idSuffix, imgPath) {
    if (!data){
        data = { ItemName: 'Empty' };
    }
    addInventoryItemEl(equippedParentEl, emptyItemEl, data, idSuffix, imgPath);
}
