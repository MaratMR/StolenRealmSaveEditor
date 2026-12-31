const MIGHT_GUID = "8e292abd-54a8-4696-b653-1b11ec6f757a";
const DEXTERITY_GUID = "a62aab5a-db9f-45be-a243-2ab12a7c80db";
const VITALITY_GUID = "8df0518e-40fa-4e46-836a-a19b95968a18";
const INTELLIGENCE_GUID = "aeba5152-14a9-42ca-b90b-26eafd7a4a04";
const REFLEX_GUID = "d19f1e26-3c80-4b4c-a9bf-214246d62ee1";

const mightInputEl = document.querySelector('#might');
const dexterityInputEl = document.querySelector('#dexterity');
const vitalityInputEl = document.querySelector('#vitality');
const intelligenceInputEl = document.querySelector('#intelligence');
const reflexInputEl = document.querySelector('#reflex');

const decreaseButtons = document.querySelectorAll('.decrease-btn');
decreaseButtons.forEach(btn => btn.addEventListener('click', (e) => {
    const input = e.target.parentElement.querySelector('input');
    
    if (Number(input.value) > input.min) {
        input.value = (Number(input.value) - 1).toString();
    }
}));

const increaseButtons = document.querySelectorAll('.increase-btn');
increaseButtons.forEach(btn => btn.addEventListener('click', (e) => {
    const input = e.target.parentElement.querySelector('input');
    
    if (Number(input.value) < input.max) {
        input.value = (Number(input.value) + 1).toString();
    }
}));

function loadAttributes() {
    mightInputEl.value = MAIN_JSON.AttributesAndSkills[MIGHT_GUID];
    dexterityInputEl.value = MAIN_JSON.AttributesAndSkills[DEXTERITY_GUID];
    vitalityInputEl.value = MAIN_JSON.AttributesAndSkills[VITALITY_GUID];
    intelligenceInputEl.value = MAIN_JSON.AttributesAndSkills[INTELLIGENCE_GUID];
    reflexInputEl.value = MAIN_JSON.AttributesAndSkills[REFLEX_GUID];
}