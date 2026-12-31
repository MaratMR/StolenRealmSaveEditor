const dropZoneEl = document.getElementById('dropzone');
const fileInputEl = document.getElementById('fileInput');

// Клик по зоне — открыть диалог выбора
dropZoneEl.addEventListener('click', () => fileInputEl.click());

// Разрешить сброс
dropZoneEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZoneEl.style.borderColor = '#4a90e2';
});

// Убрать подсветку
['dragleave','drop'].forEach(ev =>
    dropZoneEl.addEventListener(ev, () => dropZoneEl.style.borderColor = '#888')
);

// Обработка drop
dropZoneEl.addEventListener('drop', async (e) => {
    e.preventDefault();
    const items = e.dataTransfer.items;
    const files = items && items.length ? Array.from(items)
            .filter(i => i.kind === 'file')
            .map(i => i.getAsFile())
        : Array.from(e.dataTransfer.files);

    if (files && files[0]) {
        handleFile(files[0]);
    }
});

// Обработка выбора файлом
fileInputEl.addEventListener('change', () => {
    if (fileInputEl.files && fileInputEl.files[0]) {
        handleFile(fileInputEl.files[0]);
    }
});

async function handleFile(file) {
    const type = file.type || 'application/octet-stream';
    if (type === 'application/json') {
        const reader = new FileReader();
        
        reader.onload = () => {
            try {
                MAIN_JSON = JSON.parse(reader.result);

                const dropZoneContainerEl = document.getElementById('dropzone-container');
                const mainContainerEl = document.getElementById('main-container');
                
                loadAllData();
                
                dropZoneContainerEl.hidden = true;
                mainContainerEl.hidden = false;
            }
            catch (error) {
                showToast("Error", "Can't load file");
                console.error(error);
            }
        };
        
        reader.readAsText(file);
    } else {
        showToast("Warning", "File must have extension <b>.json!</b>");
    }
}