const comparer = new Intl.Collator('en', { sensitivity: 'base' });
const tier1Guid = 'a50cd964-536e-4fab-ad51-e4fe47e0f94f';
const tier2Guid = '0ea9a23e-a6e2-4846-b2a5-3c95ee6832a8';
const tier3Guid = 'd4054a7e-c0fc-423b-8a43-4945d93774b1';

const inventoryParentEl = document.querySelector('#accordionInventory');
const emptyItemEl = document.querySelector('#empty-item');

function loadInventory() {

    const inventoryItems = MAIN_JSON.Items.filter((item) => item.EquippedSlotIndex === -1);
    const readableItems = inventoryItems.map(item => getReadableItem(item));

    readableItems.sort((a, b) => comparer.compare(a.ItemName, b.ItemName));

    readableItems.forEach((data) => addInventoryItemEl(inventoryParentEl, emptyItemEl, data));
}

function getReadableItem(serializedData) {
    if (!serializedData) {
        return null;
    }
    
    const i = ITEMS.filter(x => x.Guid === serializedData.ItemGuid)[0];
    i.NumStacks = serializedData.NumStacks;
    i.ItemModIDs = serializedData.ItemModIDs;
    i.ItemLevel = serializedData.ItemLevel;

    return i;
}

function addInventoryItemEl(parentEl, emptyItemEl, data,
                            idSuffix = null, forceImgPath = null, addToStart = false) {
    const itemEl = emptyItemEl.cloneNode(true);

    const header = itemEl.querySelector('.accordion-header');
    header.id = `heading-${idSuffix ?? data.Guid}`;

    const collapseBtnEl = itemEl.querySelector('.accordion-button');
    const itemBodyEl = itemEl.querySelector('.accordion-collapse');

    const collapseId = `collapse-${idSuffix ?? data.Guid}`;
    itemBodyEl.id = collapseId;

    collapseBtnEl.setAttribute('data-bs-target', `#${collapseId}`);
    collapseBtnEl.setAttribute('aria-controls', collapseId);

    itemBodyEl.setAttribute('aria-labelledby', header.id);
    itemBodyEl.setAttribute('data-bs-parent', `#${parentEl.id}`);

    if (data) {
        const collapseBtnTxtEl = collapseBtnEl.querySelector('.item-title');
        
        setItemTitle(collapseBtnTxtEl, data);
        collapseBtnTxtEl.style.color = getItemTitleColor(data.Rarity);

         // TODO: описание предмета
    }

    if (!data || !data.Guid) {
        collapseBtnEl.disabled = true;
    }

    const imgPath = forceImgPath ?? getImagePath(data?.ItemType);
    collapseBtnEl.querySelector('img').setAttribute('src', imgPath);

    if (addToStart) {
        const firstItem = parentEl.querySelector('.accordion-item:not([hidden])');
        if (firstItem) {
            parentEl.insertBefore(itemEl, firstItem);
        } else {
            parentEl.appendChild(itemEl);
        }
    } else {
        parentEl.appendChild(itemEl);
    }
    
    itemEl.hidden = false;
    return itemEl;
}

function setItemTitle(contentEl, data){
    contentEl.textContent = data.ItemName;
    let starColor = null;

    if (data.ItemModIDs?.length > 1){
        data.ItemModIDs.sort((a, b) => comparer.compare(a.ItemModType, b.ItemModType));
        
        data.ItemModIDs.forEach(modGuid => {
            const mod = ITEMS_MODS.filter(x => x.Guid === modGuid)[0];
            
            switch (mod.ItemModType){
                case '0':
                    contentEl.textContent = `${mod.Name} ${contentEl.textContent}`;
                    break;
                case '1':
                    contentEl.textContent = `${contentEl.textContent} ${mod.SuffixPretext} ${mod.Name}`;
                    break;
                case '2':
                    if (mod.Guid === tier1Guid) starColor  = 'lightgreen';
                    else if (mod.Guid === tier2Guid) starColor  = 'yellow'; // TODO: what color?
                    else if (mod.Guid === tier3Guid) starColor  = 'red';
                    else starColor = 'white';
                    break;
            }
        });

        if (starColor) {
            const mark = document.createElement('span');
            mark.style.color = starColor;
            mark.textContent = '*';
            contentEl.append(mark);
        }
    }

    if (data.NumStacks > 1){
        contentEl.textContent = `${contentEl.textContent} (${data.NumStacks})`;
    }
}

function getImagePath(itemType) {
    switch (itemType) {
        case "0": return 'content/sword.png';
        case "1": return 'content/shield.png';
        case "2": return 'content/head.png';
        case "3": return 'content/chest.png';
        case "4": return 'content/ring.png';
        case "5": return 'content/amulet.png';
        case "6": return 'content/consumable.png';
        case "7": return 'content/material.png';
        case "8": return 'content/sword.png';
        case "9": return 'content/commodity.png';
    }
}

function getItemTitleColor(rarity){
    switch (rarity) {
        case '0': return 'white';
        case '1': return '#8cff81';
        case '2': return '#6bc6d9';
        case '3': return '#ff69fb';
        case '4': return '#faa068';
        default: return 'gray';
    }
}