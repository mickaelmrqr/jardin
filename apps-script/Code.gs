/**
 * Mon jardin - pont de synchronisation Google Sheet.
 * 1) Ouvrir le Google Sheet "Mon jardin - base de données" > Extensions > Apps Script
 * 2) Coller ce code, puis Paramètres du projet > Propriétés du script > ajouter CLE = un mot de passe de votre choix
 * 3) Déployer > Nouveau déploiement > Application Web > Exécuter en tant que : Moi ; Accès : Tout le monde
 * 4) Copier l'URL (se terminant par /exec) et le mot de passe dans l'appli : Parents > Réglages > Synchronisation
 */
var CHUNK = 40000;

function doPost(e) {
  var out;
  try {
    var b = JSON.parse(e.postData.contents);
    var cle = PropertiesService.getScriptProperties().getProperty('CLE');
    if (!cle || b.key !== cle) throw new Error('mot de passe incorrect');
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      if (b.action === 'info') out = { ok: true, rev: getRev() };
      else if (b.action === 'pull') out = { ok: true, data: readBlob() };
      else if (b.action === 'push') { writeBlob(b.data); writeTables(b.tables || {}); setRev(b.rev); out = { ok: true }; }
      else throw new Error('action inconnue');
    } finally { lock.releaseLock(); }
  } catch (err) { out = { ok: false, error: String(err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('Mon jardin : pont actif'); }

function getRev() { return Number(PropertiesService.getScriptProperties().getProperty('REV') || 0); }
function setRev(r) { PropertiesService.getScriptProperties().setProperty('REV', String(r || Date.now())); }
function sheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(name);
  return s || ss.insertSheet(name);
}
function writeBlob(data) {
  var s = sheet('Données'), txt = JSON.stringify(data), rows = [['Sauvegarde technique (ne pas modifier)']];
  for (var i = 0; i < txt.length; i += CHUNK) rows.push([txt.substr(i, CHUNK)]);
  s.clearContents();
  s.getRange(1, 1, rows.length, 1).setNumberFormat('@').setValues(rows);
}
function readBlob() {
  var s = sheet('Données'), n = s.getLastRow();
  if (n < 2) return null;
  var v = s.getRange(2, 1, n - 1, 1).getValues(), t = '';
  for (var i = 0; i < v.length; i++) t += v[i][0];
  return JSON.parse(t);
}
function writeTables(tables) {
  Object.keys(tables).forEach(function (name) {
    var rows = tables[name]; if (!rows || !rows.length) return;
    var s = sheet(name), w = rows[0].length;
    rows = rows.map(function (r) { while (r.length < w) r.push(''); return r.slice(0, w).map(function (x) { return x === null || x === undefined ? '' : x; }); });
    s.clearContents();
    s.getRange(1, 1, rows.length, w).setNumberFormat('@').setValues(rows);
    s.getRange(1, 1, 1, w).setBackground('#6D3DF0').setFontColor('#FFFFFF').setFontWeight('bold');
    s.setFrozenRows(1);
  });
}
