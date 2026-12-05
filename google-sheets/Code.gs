// Google Apps Script for the "Donuts Maman" Google Sheet.
// Paste into Extensions > Apps Script, put your private code below, then
// Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
// The code is the only lock: keep it out of GitHub.
const TOKEN = 'COLLE_TON_CODE_ICI';

const SHEET = 'Commandes';
const KEYS = ['id', 'created', 'day', 'time', 'name', 'phone', 'address', 'count', 'items', 'subtotal', 'discount', 'delivery', 'total', 'status', 'mode', 'prices', 'fee', 'cost'];
const HEAD = ['ID', 'Créée le', 'Jour', 'Heure', 'Client', 'Téléphone', 'Adresse', 'Donuts', 'Détail', 'Sous-total', 'Remise', 'Livraison', 'Total', 'Statut', 'Mode', 'Prix (app)', 'Frais livreur', 'Coût ingrédients (app)'];
// One tab per kind of record; body.sheet picks it (orders by default)
const TABLES = {
  orders: {name: SHEET, keys: KEYS, head: HEAD},
  exp: {name: 'Dépenses', keys: ['id', 'created', 'day', 'category', 'amount', 'note', 'item', 'makes', 'donuts'], head: ['ID', 'Créée le', 'Jour', 'Catégorie', 'Montant', 'Note', 'Article', 'Fait (donuts)', 'Pour les donuts']},
  waste: {name: 'Invendus', keys: ['id', 'created', 'day', 'count'], head: ['ID', 'Créée le', 'Jour', 'Donuts invendus']},
  menu: {name: 'Donuts', keys: ['id', 'created', 'name', 'price', 'color', 'img'], head: ['ID', 'Créé le', 'Nom', 'Prix', 'Couleur', 'Image']},
  conf: {name: 'Réglages', keys: ['id', 'created', 'value'], head: ['Réglage', 'Créé le', 'Valeur']}
};

function sheet_(t) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(t.name);
  if (!sh) { sh = ss.insertSheet(t.name); sh.appendRow(t.head); sh.setFrozenRows(1); }
  else if (sh.getLastColumn() < t.head.length) sh.getRange(1, 1, 1, t.head.length).setValues([t.head]); // columns added later
  return sh;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Text is stored with a leading ' so Sheets keeps it as typed: phone numbers keep their 0,
// dates stay plain text, and a name starting with = never runs as a formula.
function cell_(v) {
  return typeof v === 'number' ? v : "'" + String(v == null ? '' : v);
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({error: 'json'}); }
  if (body.token !== TOKEN) return out_({error: 'auth'});

  // Link to this Sheet, for the app's settings screen
  if (body.action === 'url') return out_({url: SpreadsheetApp.getActive().getUrl()});

  const t = TABLES[body.sheet || 'orders'];
  if (!t) return out_({error: 'sheet'});
  const sh = sheet_(t), KEYS = t.keys;
  if (body.action === 'add') {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const last = sh.getLastRow();
      const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])) : [];
      (body.orders || []).forEach(o => {
        if (ids.indexOf(String(o.id)) === -1) sh.appendRow(KEYS.map(k => cell_(o[k])));
      });
    } finally {
      lock.releaseLock();
    }
    return out_({ok: true});
  }

  // Change only some fields of existing rows, e.g. {id, status: 'livrée'}: other fields edited elsewhere stay
  if (body.action === 'status') {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const last = sh.getLastRow();
      const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])) : [];
      (body.orders || []).forEach(o => {
        const i = ids.indexOf(String(o.id));
        if (i > -1) Object.keys(o).forEach(k => { const c = KEYS.indexOf(k); if (c > 0) sh.getRange(i + 2, c + 1).setValue(cell_(o[k])); });
      });
    } finally {
      lock.releaseLock();
    }
    return out_({ok: true});
  }

  // Rewrite whole orders after an edit (adds them if the Sheet lost them)
  if (body.action === 'update') {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const last = sh.getLastRow();
      const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])) : [];
      (body.orders || []).forEach(o => {
        const i = ids.indexOf(String(o.id)), row = KEYS.map(k => cell_(o[k]));
        if (i > -1) sh.getRange(i + 2, 1, 1, KEYS.length).setValues([row]); else sh.appendRow(row);
      });
    } finally {
      lock.releaseLock();
    }
    return out_({ok: true});
  }

  // Remove orders by id, bottom up so row numbers stay right
  if (body.action === 'delete') {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const last = sh.getLastRow();
      const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])) : [];
      const gone = (body.ids || []).map(String);
      for (let i = ids.length - 1; i >= 0; i--) if (gone.indexOf(ids[i]) > -1) sh.deleteRow(i + 2);
    } finally {
      lock.releaseLock();
    }
    return out_({ok: true});
  }

  if (body.action === 'list') {
    const range = sh.getDataRange(), rows = range.getDisplayValues().slice(1), raw = range.getValues().slice(1);
    const num = ['count', 'subtotal', 'discount', 'delivery', 'total', 'amount', 'makes', 'price', 'fee'];
    // A number cell is read as the number itself; typed text like "1 234,50" drops its spaces and uses , as the decimal point
    const toNum = v => typeof v === 'number' ? v : Number(String(v).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.').replace(/[^\d.-]/g, '')) || 0;
    // keep each row next to its raw numbers before skipping blank rows, so a gap can't shift them
    const orders = rows.map((r, j) => [r, raw[j]]).filter(([r]) => r[0]).map(([r, n]) => {
      const o = {};
      KEYS.forEach((k, i) => { o[k] = num.indexOf(k) > -1 ? toNum(n[i]) : r[i]; });
      return o;
    });
    return out_({orders: orders});
  }

  return out_({error: 'action'});
}
