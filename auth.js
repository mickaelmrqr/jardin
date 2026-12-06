'use strict';
/* Mon jardin - comptes, familles et synchronisation (chargé après app.js, qu'il complète). */
const CFG = window.JARDIN || {};
const AK = 'jardin.auth', DK = id => 'jardin.v2.' + id;
let AUTH = (() => { try { return JSON.parse(localStorage.getItem(AK)) || {}; } catch (e) { return {}; } })();
const saveAuth = () => { try { localStorage.setItem(AK, JSON.stringify(AUTH)); } catch (e) { /* stockage plein ou bloqué */ } };
Object.assign(ui, { mode: 'welcome', au: { step: 'init' }, fam: null, cid: null, preview: false, dataCid: null, fresh: {}, cedit: null });
const val = id => ((document.getElementById(id) || {}).value || '').trim();

// ---------- serveur ----------
async function api(a, body) {
  if (!CFG.API) throw new Error('Le serveur n\'est pas encore configuré');
  let r;
  try { r = await fetch(CFG.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ a }, body)) }); }
  catch (e) { throw new Error('Pas de connexion au serveur'); }
  let j; try { j = await r.json(); } catch (e) { throw new Error('Réponse inattendue du serveur'); }
  if (!j.ok) { const e = new Error(j.error || 'Erreur'); e.code = j.code; throw e; }
  return j;
}
const adultCall = (a, body) => api(a, Object.assign({ t: AUTH.adult && AUTH.adult.token }, body));

// ---------- données par enfant ----------
let SIG = new Map();
const itemKeys = () => {
  const o = [];
  S.log.forEach(x => o.push(['l|' + x.d + '|' + x.mid, x])); S.weather.forEach(x => o.push(['w|' + x.d + '|' + x.t + '|' + x.k, x]));
  S.requests.forEach(x => o.push(['q|' + x.id, x])); S.moments.forEach(x => o.push(['m|' + x.d + '|' + x.t + '|' + x.type, x]));
  S.rewards.forEach(x => o.push(['r|' + x.key, x])); (S.screens || []).forEach(x => o.push(['s|' + x.id, x])); return o;
};
const sigOf = x => { const c = Object.assign({}, x); delete c.u; return JSON.stringify(c); };
const primeSigs = () => { SIG = new Map(itemKeys().map(([k, x]) => [k, sigOf(x)])); };
function stamp() { const now = Date.now(); for (const [k, x] of itemKeys()) { const s = sigOf(x); if (SIG.get(k) !== s) { x.u = now; SIG.set(k, s); } } }
function loadChild(cid, prenom) {
  const d = DEF(); let had = false;
  try { const raw = JSON.parse(localStorage.getItem(DK(cid)) || 'null'); if (raw && typeof raw === 'object') { had = true; Object.assign(d, raw); d.settings = Object.assign(DEF().settings, raw.settings || {}); } } catch (e) { /* données illisibles */ }
  if (prenom) d.settings.prenom = prenom;
  S = d; ui.dataCid = cid; ui.fresh[cid] = !had; primeSigs();
}
window.save = function (touch = true) {
  if (touch) { stamp(); S.rev = Date.now(); }
  if (ui.dataCid) { try { localStorage.setItem(DK(ui.dataCid), JSON.stringify(S)); } catch (e) { toast('Impossible d\'enregistrer sur cet appareil'); } }
  if (touch) { clearTimeout(window.__st); window.__st = setTimeout(() => syncNow(true), 2500); }
};
window.exportable = function () {
  const c = JSON.parse(JSON.stringify(S)); c.settings = { prenom: S.settings.prenom || '', goal: S.settings.goal || 8, ecran: S.settings.ecran || 60 }; return c;
};
const _eval = window.evalRewards;
window.evalRewards = function () { if (ui.mode === 'parent') _eval(); };

function curSession() {
  if (ui.mode === 'parent' || (ui.mode === 'child' && ui.preview)) return AUTH.adult && ui.cid ? { token: AUTH.adult.token, cid: ui.cid, parent: true } : null;
  if (ui.mode === 'child') return AUTH.child ? { token: AUTH.child.token, cid: AUTH.child.cid } : null;
  return null;
}
let syncBusy = false, syncAgain = false;
window.syncNow = async function (silent) {
  const sess = curSession();
  if (!sess || !CFG.API) return;
  if (syncBusy) { syncAgain = true; return; }
  syncBusy = true;
  const cid = sess.cid, sentRev = S.rev, fresh = !!ui.fresh[cid];
  try {
    const r = await api('sync', { t: sess.token, cid, data: fresh ? null : exportable() });
    if (ui.dataCid === cid) {
      if (r.data) {
        ui.fresh[cid] = false;
        if (S.rev === sentRev) applyMerged(r.data); else syncAgain = true;
      } else if (fresh) { ui.fresh[cid] = false; if (sess.parent) syncAgain = true; }
    }
    if (!silent) toast('Synchronisé');
  } catch (e) {
    if (e.code === 'auth') {
      if (sess.parent) { AUTH.adult = null; ui.fam = null; } else AUTH.child = null;
      saveAuth(); ui.mode = 'welcome'; ui.preview = false; render(); toast('Session expirée, reconnecte-toi');
    } else if (!silent) toast(e.message);
  } finally {
    syncBusy = false;
    if (syncAgain) { syncAgain = false; setTimeout(() => syncNow(true), 300); }
  }
};
function applyMerged(data) {
  const prenom = S.settings.prenom, d = Object.assign(DEF(), data);
  d.settings = Object.assign(DEF().settings, data.settings || {}); if (prenom) d.settings.prenom = prenom;
  const changed = JSON.stringify(d) !== JSON.stringify(S);
  S = d; primeSigs();
  try { localStorage.setItem(DK(ui.dataCid), JSON.stringify(S)); } catch (e) { /* ignoré */ }
  const ae = document.activeElement;
  if (changed && !ui.modal && !ui.form && !(ae && /INPUT|TEXTAREA/.test(ae.tagName))) render();
}
setInterval(() => { if (!document.hidden && curSession()) syncNow(true); }, 45000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && curSession()) syncNow(true); });

// ---------- écrans de connexion ----------
const authShell = html => `<div class="shell"><main class="main" id="main">${html}</main></div>`;
const errLine = () => ui.au && ui.au.err ? `<p style="color:var(--pink);margin:10px 0 0;font-weight:700" role="alert">${esc(ui.au.err)}</p>` : '';
const busyAttr = () => ui.au && ui.au.busy ? 'disabled' : '';
function welcomeHTML() {
  return `<div class="gate"><div style="display:flex;justify-content:center">${tree(4, 150)}</div>
  <h1 class="title" style="margin-top:6px">Mon jardin</h1><p class="subt">Qui es-tu ?</p>
  <div class="col" style="margin-top:22px"><button class="btn pink block" style="min-height:64px;font-size:22px" data-a="goChild">Je suis l'enfant</button>
  <button class="btn block" style="min-height:64px;font-size:22px" data-a="goAdult">Je suis un adulte</button></div></div>`;
}
function childLoginHTML() {
  return `<div class="gate" style="text-align:left"><h1 class="title" style="text-align:center">Salut !</h1><p class="subt" style="text-align:center">Entre tes informations</p>
  <label class="f" for="cl-code">Code famille</label><input id="cl-code" type="text" autocapitalize="characters" autocomplete="off" maxlength="8" value="${esc(AUTH.code || '')}" placeholder="ABC-123">
  <label class="f" for="cl-nom">Ton prénom</label><input id="cl-nom" type="text" autocomplete="off" maxlength="30">
  <label class="f" for="cl-pw">Ton mot de passe</label><input id="cl-pw" type="password" autocomplete="off" maxlength="40">
  ${errLine()}<div class="col" style="margin-top:16px"><button class="btn pink block" data-a="childGo" ${busyAttr()}>${ui.au.busy ? 'Un instant…' : 'Entrer'}</button>
  <button class="btn line block" data-a="backWelcome">Retour</button></div></div>`;
}
function adultHTML() {
  const a = ui.au, back = '<button class="btn line block" data-a="backWelcome">Retour</button>';
  if (a.step === 'google') return `<div class="gate"><h1 class="title">Espace adulte</h1><p class="subt">Connecte-toi avec ton compte Google</p>
    <div id="gbtn" style="display:flex;justify-content:center;margin:20px 0;min-height:44px"></div>${errLine()}<div class="col" style="margin-top:8px">${back}</div></div>`;
  if (a.step === 'pw') return `<div class="gate"><h1 class="title">Mot de passe famille</h1><p class="subt">${esc(a.email || (AUTH.adult && AUTH.adult.email) || '')}</p>
    <input id="ad-pw" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" aria-label="Mot de passe famille à 6 chiffres" style="margin-top:16px;text-align:center;font-size:28px;letter-spacing:10px">
    ${errLine()}<div class="col" style="margin-top:14px"><button class="btn block" data-a="adultPw" ${busyAttr()}>${a.busy ? 'Un instant…' : 'Valider'}</button>
    <button class="btn soft block" data-a="adultOther">Utiliser un autre compte Google</button>${back}</div></div>`;
  if (a.step === 'create') return `<div class="gate" style="text-align:left"><h1 class="title" style="text-align:center">Créer ta famille</h1><p class="subt" style="text-align:center">${esc(a.email || '')}</p>
    <label class="f" for="cr-nom">Nom de la famille</label><input id="cr-nom" type="text" maxlength="40" placeholder="Famille Martin">
    <label class="f" for="cr-pw">Mot de passe famille (6 chiffres)</label><input id="cr-pw" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off">
    <label class="f" for="cr-pw2">Confirme le mot de passe</label><input id="cr-pw2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off">
    ${errLine()}<div class="col" style="margin-top:14px"><button class="btn block" data-a="adultCreate" ${busyAttr()}>${a.busy ? 'Un instant…' : 'Créer la famille'}</button>
    <button class="btn soft block" data-a="adultOther">Utiliser un autre compte Google</button>${back}</div></div>`;
  if (a.step === 'denied') return `<div class="gate"><h1 class="title">Compte non reconnu</h1>
    <p class="subt" style="margin-top:8px">${esc(a.email || '')} n'est dans aucune famille et n'est pas autorisé à en créer une.</p>
    <p style="margin-top:12px;line-height:1.4">Demande à un adulte de ta famille de t'inviter (Espace adulte, onglet Plus, puis Famille), ou à l'administrateur de t'autoriser.</p>
    <div class="col" style="margin-top:16px"><button class="btn soft block" data-a="adultOther">Utiliser un autre compte Google</button>${back}</div></div>`;
  return '';
}
function authScreen() { return authShell(ui.mode === 'welcome' ? welcomeHTML() : ui.mode === 'childlogin' ? childLoginHTML() : adultHTML()); }

// Google Identity Services
let gsiLoading = null;
function loadGsi() {
  if (window.google && google.accounts) return Promise.resolve();
  if (!gsiLoading) gsiLoading = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { gsiLoading = null; ko(new Error('Google est inaccessible')); }; document.head.appendChild(s); });
  return gsiLoading;
}
async function initGoogle() {
  const el = document.getElementById('gbtn'); if (!el) return;
  if (!CFG.CLIENT_ID) { ui.au.err = 'La connexion Google n\'est pas encore configurée'; return render(); }
  try { await loadGsi(); } catch (e) { ui.au.err = e.message; return render(); }
  google.accounts.id.initialize({ client_id: CFG.CLIENT_ID, callback: onCred, ux_mode: 'popup' });
  const el2 = document.getElementById('gbtn'); if (el2) google.accounts.id.renderButton(el2, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'fr', width: 280 });
}
async function onCred(resp) {
  ui.au.busy = true; ui.au.err = ''; render();
  try {
    const r = await api('gcheck', { idToken: resp.credential });
    ui.au = { step: r.status === 'member' ? 'pw' : r.canCreate ? 'create' : 'denied', email: r.email, idToken: resp.credential };
  } catch (e) { ui.au = { step: 'google', err: e.message }; }
  render();
}
function afterAuth() {
  if (ui.mode === 'adult' && ui.au.step === 'google' && !ui.au.err) initGoogle();
  const f = document.querySelector('#cl-code') && !val('cl-code') ? 'cl-code' : document.querySelector('#cl-nom') ? 'cl-nom' : document.querySelector('#ad-pw') ? 'ad-pw' : document.querySelector('#cr-nom') ? 'cr-nom' : '';
  if (f) { const el = document.getElementById(f); if (el) el.focus(); }
}

// ---------- rendu ----------
function fixMode() {
  if (ui.mode === 'child' && !ui.preview) {
    if (!AUTH.child) { ui.mode = 'welcome'; return; }
    if (ui.dataCid !== AUTH.child.cid) loadChild(AUTH.child.cid, AUTH.child.prenom);
  } else if (ui.mode === 'child' && ui.preview) {
    if (!ui.fam || !ui.cid) { ui.preview = false; ui.mode = 'welcome'; return; }
    if (ui.dataCid !== ui.cid) loadChild(ui.cid, kidName(ui.cid));
  } else if (ui.mode === 'parent') {
    if (!ui.fam || !AUTH.adult) { ui.mode = 'welcome'; return; }
    if (ui.cid && !ui.fam.enfants.some(k => k.id === ui.cid)) ui.cid = ui.fam.enfants[0] ? ui.fam.enfants[0].id : null;
    if (ui.cid && ui.dataCid !== ui.cid) loadChild(ui.cid, kidName(ui.cid));
  }
}
const kidName = id => { const k = ui.fam && ui.fam.enfants.find(x => x.id === id); return k ? k.prenom : ''; };
const _render = window.render;
window.render = function () {
  fixMode();
  if (['welcome', 'childlogin', 'adult'].includes(ui.mode)) { $('#app').innerHTML = authScreen(); afterAuth(); return; }
  _render();
};
const _currentNav = window.currentNav;
window.currentNav = function () { return ui.mode === 'parent' && ui.route === 'p-famille' ? 'p-plus' : _currentNav(); };

const _pValider = window.pValider;
window.pValider = function () {
  const ask = S.rewards.filter(r => r.req && !r.used);
  return _pValider() + (ask.length ? `<h2 class="lab">Récompenses demandées</h2><div class="col">${ask.map(r => `<div class="card vio row"><span class="grow" style="font-family:Fredoka;font-weight:500;font-size:19px">${esc(r.txt)}</span><button class="btn pink sm" data-a="rwOk" data-id="${r.id}">Accepter</button></div>`).join('')}</div>` : '');
};
window.pPlus = function () {
  const item = (r, ic, t, s) => `<button class="card row" data-a="go" data-r="${r}" style="width:100%;border:0;text-align:left;min-height:64px"><span style="color:var(--vio)">${ico(ic, 28)}</span><span class="grow"><span style="display:block;font-size:17px">${t}</span><span class="small">${s}</span></span></button>`;
  return pHead('Plus') + `<div class="col">${item('p-famille', I.heart, 'Famille', 'Code famille, adultes, enfants et mots de passe')}${item('p-moments', I.heart, 'Gentillesse et crises', 'Noter un moment')}${item('p-meteo', I.cloud, 'Météo des humeurs', 'Historique et mots')}${item('p-reglages', I.gear, 'Réglages', 'Objectif de la semaine')}<button class="btn line block" data-a="unlock" style="margin-top:6px">Quitter l'espace adulte</button></div>`;
};
window.pReglages = function () {
  return backBtn('p-plus') + pHead('Réglages', S.settings.prenom || '') +
    `<label class="f" for="s-goal">Objectif de squishies par semaine</label><input id="s-goal" type="number" min="1" max="30" data-s="goal" value="${S.settings.goal}">
    <label class="f" for="s-ecran">Temps d'écran par jour (minutes)</label><input id="s-ecran" type="number" min="1" max="600" data-s="ecran" value="${S.settings.ecran || 60}">
    <div class="col" style="margin-top:14px"><button class="btn soft block" data-a="exportData">Exporter les données (fichier)</button></div>`;
};
const _screen = window.screen;
window.screen = function () {
  if (ui.mode === 'parent') {
    if (ui.route === 'p-famille') return pFamille();
    const kids = ui.fam.enfants;
    if (!kids.length) return pHead('Bienvenue') + `<div class="card">Ajoute d'abord un enfant pour commencer.</div><button class="btn block" data-a="go" data-r="p-famille" style="margin-top:12px">Ajouter un enfant</button>`;
    const bar = kids.length > 1 ? `<div class="wrap" style="margin-bottom:12px">${kids.map(k => chip(k.prenom, k.id === ui.cid, 'pickChild', `data-id="${k.id}"`)).join('')}</div>` : '';
    return bar + _screen();
  }
  let h = _screen();
  if (ui.mode === 'child' && ui.route === 'home') {
    const rw = S.rewards.find(r => !r.used);
    if (rw && rw.req) h = h.replace(/<button class="btn pink sm" data-a="useReward"[^>]*>Utiliser<\/button>/, '<span class="pill later">Un adulte valide…</span>');
  }
  return h;
};

function pFamille() {
  const f = ui.fam, me = AUTH.adult.email, ed = ui.cedit;
  const adults = f.adultes.map(e => `<div class="card row" style="padding:6px 6px 6px 14px"><span class="grow" style="overflow-wrap:anywhere">${esc(e)}${e === me ? ' <span class="small">(toi)</span>' : ''}</span>${e === me ? '' : `<button class="btn soft sm" data-a="famRmAdult" data-e="${esc(e)}" aria-label="Retirer ${esc(e)}">${ico(I.trash, 18)}</button>`}</div>`).join('');
  const kids = f.enfants.map(k => `<div class="card row" style="padding:6px 6px 6px 14px"><span class="grow">${esc(k.prenom)}</span><button class="btn soft sm" data-a="childEdit" data-id="${k.id}">Modifier</button></div>`).join('');
  const form = ed ? `<div class="card col" style="margin-top:8px"><p class="lab" style="margin:0">${ed.id ? 'Modifier ' + esc(kidName(ed.id)) : 'Nouvel enfant'}</p>
    <label class="f" for="ch-nom">Prénom</label><input id="ch-nom" type="text" maxlength="30" value="${esc(ed.id ? kidName(ed.id) : '')}">
    <label class="f" for="ch-pw">Mot de passe de l'enfant${ed.id ? ' (laisser vide pour ne pas changer)' : ''}</label><input id="ch-pw" type="text" maxlength="40" autocomplete="off" autocapitalize="off">
    ${ui.ferr ? `<p style="color:var(--pink);font-weight:700">${esc(ui.ferr)}</p>` : ''}
    <div class="col" style="margin-top:8px"><button class="btn block" data-a="childSaveBtn">Enregistrer</button>${ed.id ? `<button class="btn line block" data-a="childDelBtn">${ico(I.trash, 20)}Supprimer cet enfant</button>` : ''}<button class="btn soft block" data-a="childCancel">Annuler</button></div></div>` : '';
  return pHead('Ma famille', f.famille) +
    `<div class="card soft" style="text-align:center"><p class="small">Code famille (pour la connexion de l'enfant)</p><p style="font-family:Fredoka;font-weight:600;font-size:34px;letter-spacing:4px">${esc(f.code)}</p></div>
    <h2 class="lab">Adultes (${f.adultes.length} sur 2)</h2><div class="col" style="gap:6px">${adults}</div>
    ${f.adultes.length < 2 ? `<label class="f" for="adm-mail">Inviter un deuxième adulte (compte Google)</label><div class="row"><input id="adm-mail" type="text" inputmode="email" autocapitalize="off" class="grow" placeholder="prenom@gmail.com"><button class="btn sm" data-a="famAddAdult">Inviter</button></div><p class="small" style="margin-top:4px">Cette personne se connecte avec son compte Google, puis le mot de passe famille.</p>` : ''}
    <h2 class="lab">Enfants</h2><div class="col" style="gap:6px">${kids || '<div class="card">Aucun enfant pour le moment.</div>'}</div>
    ${form}${ed ? '' : '<button class="btn soft block" style="margin-top:10px" data-a="childNew">Ajouter un enfant</button>'}
    <h2 class="lab">Mot de passe famille</h2><div class="row"><input id="fp-old" type="password" inputmode="numeric" maxlength="6" placeholder="Actuel" autocomplete="off" aria-label="Mot de passe actuel"><input id="fp-new" type="password" inputmode="numeric" maxlength="6" placeholder="Nouveau" autocomplete="off" aria-label="Nouveau mot de passe"></div>
    <button class="btn soft block" style="margin-top:8px" data-a="famPass">Changer le mot de passe famille</button>
    <h2 class="lab">Cet appareil</h2><div class="col">${AUTH.child ? `<button class="btn line block" data-a="childOut">Déconnecter ${esc(AUTH.child.prenom)} de cet appareil</button>` : ''}<button class="btn line block" data-a="adultOut">Se déconnecter (adulte)</button></div>`;
}

// ---------- actions ----------
const snapInputs = () => { const o = {}; document.querySelectorAll('#app input').forEach(i => { if (i.id) o[i.id] = i.value; }); return o; };
const restoreInputs = o => { Object.keys(o).forEach(id => { const el = document.getElementById(id); if (el && !el.value) el.value = o[id]; }); };
const withBusy = async fn => {
  const snap = snapInputs(); ui.au.busy = true; ui.au.err = '';
  const p = fn(); /* lit les cases avant le nouvel affichage */
  render(); restoreInputs(snap);
  try { await p; } catch (e) { ui.au.busy = false; ui.au.err = e.message; if (e.code === 'auth') { AUTH.adult = null; saveAuth(); } render(); restoreInputs(snap); }
};
function enterParent(r, token) {
  if (token) AUTH.adult = { token, email: r.email };
  saveAuth(); ui.fam = r;
  ui.cid = r.enfants.some(k => k.id === AUTH.lastCid) ? AUTH.lastCid : (r.enfants[0] ? r.enfants[0].id : null);
  ui.mode = 'parent'; ui.preview = false; ui.au = { step: 'init' }; ui.form = null; ui.modal = null; ui.cedit = null;
  ui.route = r.enfants.length ? 'p-valider' : 'p-famille';
  render(); syncNow(true);
}
const famCall = async (a, body, ok) => { try { const r = await adultCall(a, body); ui.fam = Object.assign({}, ui.fam, r); delete ui.ferr; if (ok) ok(r); render(); } catch (e) { ui.ferr = e.message; if (e.code === 'auth') { AUTH.adult = null; saveAuth(); ui.mode = 'welcome'; } render(); toast(e.message); } };
Object.assign(A, {
  goChild: () => { if (AUTH.child) { ui.mode = 'child'; ui.route = 'home'; render(); syncNow(true); } else { ui.mode = 'childlogin'; ui.au = {}; render(); } },
  goAdult: () => { ui.mode = 'adult'; ui.au = { step: AUTH.adult ? 'pw' : 'google' }; render(); },
  backWelcome: () => { ui.mode = 'welcome'; ui.au = { step: 'init' }; render(); },
  childGo: () => withBusy(async () => {
    const code = val('cl-code').toUpperCase(), prenom = val('cl-nom'), password = document.getElementById('cl-pw').value;
    if (!code || !prenom || !password) throw new Error('Remplis les trois cases');
    const r = await api('clogin', { code, prenom, password });
    AUTH.child = { token: r.token, cid: r.cid, prenom: r.prenom }; AUTH.code = code; saveAuth();
    ui.au = { step: 'init' }; ui.mode = 'child'; ui.route = 'home'; ui.preview = false; loadChild(r.cid, r.prenom); render(); syncNow(true);
  }),
  adultPw: () => withBusy(async () => {
    const password = val('ad-pw'); if (!/^\d{6}$/.test(password)) throw new Error('Le mot de passe a 6 chiffres');
    if (ui.au.idToken) { const r = await api('glogin', { idToken: ui.au.idToken, password }); enterParent(r, r.token); }
    else { const r = await adultCall('unlock', { password }); enterParent(Object.assign({ email: AUTH.adult.email }, r)); }
  }),
  adultCreate: () => withBusy(async () => {
    const name = val('cr-nom'), p1 = document.getElementById('cr-pw').value, p2 = document.getElementById('cr-pw2').value;
    if (!/^\d{6}$/.test(p1)) throw new Error('Le mot de passe a 6 chiffres'); if (p1 !== p2) throw new Error('Les deux mots de passe sont différents');
    const r = await api('gcreate', { idToken: ui.au.idToken, name, password: p1 }); enterParent(r, r.token);
  }),
  adultOther: () => { AUTH.adult = null; saveAuth(); ui.fam = null; ui.au = { step: 'google' }; ui.mode = 'adult'; render(); },
  adultOut: () => { const t = AUTH.adult && AUTH.adult.token; if (t) api('logout', { t }).catch(() => { }); AUTH.adult = null; saveAuth(); ui.fam = null; ui.mode = 'welcome'; render(); },
  childOut: () => { const t = AUTH.child && AUTH.child.token; if (t) api('logout', { t }).catch(() => { }); AUTH.child = null; saveAuth(); render(); toast('Appareil déconnecté'); },
  lock: () => { if (ui.preview) { ui.preview = false; ui.mode = 'parent'; ui.route = 'p-valider'; return render(); } ui.mode = 'adult'; ui.au = { step: AUTH.adult ? 'pw' : 'google' }; render(); },
  unlock: () => { ui.preview = false; ui.form = null; if (AUTH.child) { ui.mode = 'child'; ui.route = 'home'; } else ui.mode = 'welcome'; render(); },
  seeTree: () => { ui.preview = true; ui.mode = 'child'; ui.route = 'home'; render(); },
  useReward: d => { const r = S.rewards.find(x => x.id === d.id); if (!r) return; if (ui.preview) return toast('Aperçu : seul l\'enfant peut demander'); r.req = true; save(); render(); toast('C\'est demandé ! Un adulte va valider.'); },
  rwOk: d => { const r = S.rewards.find(x => x.id === d.id); if (!r) return; r.used = true; r.ud = today(); save(); render(); toast('Récompense accordée'); },
  pickChild: d => { ui.cid = d.id; AUTH.lastCid = d.id; saveAuth(); ui.form = null; loadChild(d.id, kidName(d.id)); render(); syncNow(true); },
  famAddAdult: () => famCall('addAdult', { email: val('adm-mail') }, () => toast('Adulte invité')),
  famRmAdult: d => famCall('rmAdult', { email: d.e }),
  famPass: () => { const o = val('fp-old'), n = val('fp-new'); if (!/^\d{6}$/.test(n)) return toast('Le nouveau mot de passe a 6 chiffres'); famCall('setFamPass', { oldPassword: o, newPassword: n }, () => toast('Mot de passe famille changé')); },
  childNew: () => { ui.cedit = { id: '' }; delete ui.ferr; render(); },
  childEdit: d => { ui.cedit = { id: d.id }; delete ui.ferr; render(); },
  childCancel: () => { ui.cedit = null; delete ui.ferr; render(); },
  childSaveBtn: () => {
    const id = ui.cedit.id, prenom = val('ch-nom'), password = val('ch-pw');
    famCall('childSave', { cid: id, prenom, password }, r => {
      ui.cedit = null;
      const cid = r.cid || id;
      if (!id && cid) { ui.cid = cid; AUTH.lastCid = cid; saveAuth(); loadChild(cid, prenom); setTimeout(() => syncNow(true), 100); }
      else if (id === ui.cid) { S.settings.prenom = prenom; }
      toast('Enfant enregistré');
    });
  },
  childDelBtn: () => { const id = ui.cedit.id; ui.modal = { type: 'confirm', title: 'Supprimer cet enfant ?', text: 'Son compte est désactivé. Ses données restent dans le Google Sheet.', cb: () => famCall('childDel', { cid: id }, () => { ui.cedit = null; if (ui.cid === id) { ui.cid = null; ui.dataCid = null; } }) }; render(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && ['ad-pw', 'cl-pw', 'cr-pw2'].includes(e.target && e.target.id)) A[e.target.id === 'ad-pw' ? 'adultPw' : e.target.id === 'cl-pw' ? 'childGo' : 'adultCreate'](); });

// ---------- démarrage ----------
(function () {
  ui.cid = AUTH.lastCid || null; ui.route = 'home';
  ui.mode = AUTH.child && !AUTH.adult ? 'child' : 'welcome';
  if (ui.mode === 'child') loadChild(AUTH.child.cid, AUTH.child.prenom);
  const app = document.getElementById('app'); if (app) app.style.visibility = '';
  render(); if (ui.mode === 'child') syncNow(true);
})();
