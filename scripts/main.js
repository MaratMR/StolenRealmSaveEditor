let MAIN_JSON = {};
let ITEMS = {};
let ITEMS_MODS = {};
let FORTUNES = {};
let SKILLS = {};
let CHARACTER_ATTRIBUTES = {};

const ITEMS_URL = "https://docs.google.com/spreadsheets/d/1CErW_EABpmmNKaHyZxHPyqMMZXti15oZa-7-D1xsONI/export?format=csv&gid=0";
const ITEMS_MODS_URL = "https://docs.google.com/spreadsheets/d/1CErW_EABpmmNKaHyZxHPyqMMZXti15oZa-7-D1xsONI/export?format=csv&gid=1725848613";
const FORTUNES_URL = "https://docs.google.com/spreadsheets/d/1CErW_EABpmmNKaHyZxHPyqMMZXti15oZa-7-D1xsONI/export?format=csv&gid=1603674810";
const SKILLS_URL = "https://docs.google.com/spreadsheets/d/1CErW_EABpmmNKaHyZxHPyqMMZXti15oZa-7-D1xsONI/export?format=csv&gid=1745227324";
const CHARACTER_ATTRIBUTES_URL = "https://docs.google.com/spreadsheets/d/1CErW_EABpmmNKaHyZxHPyqMMZXti15oZa-7-D1xsONI/export?format=csv&gid=989097073";

getSpreadsSheetsData(ITEMS_URL).then(data => ITEMS = data);
getSpreadsSheetsData(ITEMS_MODS_URL).then(data => ITEMS_MODS = data);
getSpreadsSheetsData(FORTUNES_URL).then(data => FORTUNES = data);
getSpreadsSheetsData(SKILLS_URL).then(data => SKILLS = data);
getSpreadsSheetsData(CHARACTER_ATTRIBUTES_URL).then(data => CHARACTER_ATTRIBUTES = data);



function loadAllData() {
    loadGeneralInfo();
    loadAttributes();
    loadInventory();
    loadEquipped();

    loadAddItemAccordion();
}
