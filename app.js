'use strict';
/* Mon jardin - appli de suivi des missions, demandes et météo des humeurs.
   Les données restent sur l'appareil (localStorage). Synchronisation facultative via Google Apps Script. */

// ---------- utilitaires ----------
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const hm = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const dparse = ds => new Date(ds + 'T12:00:00');
const dowOf = ds => dparse(ds).getDay() || 7;
const addDays = (ds, n) => { const d = dparse(ds); d.setDate(d.getDate() + n); return ymd(d); };
const weekStart = ds => addDays(ds, 1 - dowOf(ds));
const uid = () => Math.random().toString(36).slice(2, 9);
const DL = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MONTHS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const MS = ['janv','févr','mars','avr','mai','juin','juil','août','sept','oct','nov','déc'];
const DAYFULL = ['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
const fmtDate = ds => { const d = dparse(ds); return `${DAYFULL[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const shortWeek = a => { const b = addDays(a, 6), da = dparse(a), db = dparse(b); return da.getMonth() === db.getMonth() ? `${da.getDate()} – ${db.getDate()} ${MS[db.getMonth()]}` : `${da.getDate()} ${MS[da.getMonth()]} – ${db.getDate()} ${MS[db.getMonth()]}`; };
const joursLabel = j => { if (!j || j.length === 7) return 'Tous les jours'; const s = j.slice().sort().join(''); if (s === '1234') return 'Lun à jeu'; if (s === '12345') return 'Lun à ven'; if (s === '67') return 'Week-end'; return j.slice().sort().map(d => DAYFULL[d - 1].slice(0, 3)).join(', '); };

// ---------- données ----------
const KEY = 'jardin.v1';
const DEF = () => ({
  v: 1, rev: 0,
  settings: { prenom: '', goal: 8, pinHash: '', pinSalt: '', syncUrl: '', syncKey: '', syncedRev: 0 },
  missions: [
    { id: 'm1', titre: 'Me préparer sans rappel', pts: 1, jours: [1,2,3,4,5,6,7], avant: '08:15', actif: true, subs: [] },
    { id: 'm2', titre: 'Faire mes devoirs', pts: 2, jours: [1,2,3,4], avant: '18:00', actif: true, subs: [] },
    { id: 'm3', titre: 'Ranger ma chambre', pts: 1, jours: [1,2,3,4,5,6,7], avant: '19:00', actif: true, subs: [] },
    { id: 'm4', titre: 'Un geste gentil', pts: 1, jours: [1,2,3,4,5,6,7], avant: '', actif: true, subs: [] },
    { id: 'm5', titre: 'Routine hygiène', pts: 1, jours: [1,2,3,4,5,6,7], avant: '21:00', actif: true, subs: ['Dents le matin', 'Mains avant de manger', 'Dents le soir'] },
    { id: 'm6', titre: 'Lire 10 minutes', pts: 1, jours: [6,7], avant: '', actif: false, subs: [] }
  ],
  rules: [
    { id: 'r1', nom: 'Écran bonus du soir', missions: ['m2', 'm3'], seuil: 0, avant: '18:00', jours: [1,2,3,4], alors: "+30 min d'écran", actif: true },
    { id: 'r2', nom: 'Série en semaine', missions: ['m2'], seuil: 0, avant: '18:00', jours: [1,2,3,4], alors: 'Une série le soir', actif: true },
    { id: 'r3', nom: 'Soirée film du week-end', missions: [], seuil: 5, avant: '', jours: [6,7], alors: 'Soirée film', actif: true }
  ],
  log: [], weather: [], requests: [], moments: [], rewards: [],
  menu: ["30 minutes d'écran en plus", 'Une série ce soir', 'Choisir le repas', 'Inviter une copine', 'Dormir chez une copine', 'Un moment avec papa ou maman', 'Me coucher 15 minutes plus tard le week-end']
});
let S;
function load() {
  const d = DEF();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') { Object.assign(d, raw); d.settings = Object.assign(DEF().settings, raw.settings || {}); }
  } catch (e) { /* données illisibles : on repart des valeurs par défaut */ }
  return d;
}
let saveTimer = 0;
function save(touch = true) {
  if (touch) S.rev = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Impossible d'enregistrer sur cet appareil"); }
  clearTimeout(saveTimer);
  if (S.settings.syncUrl && touch) saveTimer = setTimeout(() => syncNow(true), 4000);
}

// ---------- logique ----------
const mById = id => S.missions.find(m => m.id === id);
const entry = (d, mid) => S.log.find(e => e.d === d && e.mid === mid);
function setEntry(d, mid, patch) {
  let e = entry(d, mid);
  if (!e) { e = { d, mid, st: 'todo', at: '', subs: [] }; S.log.push(e); }
  Object.assign(e, patch);
  return e;
}
const missionsFor = d => { const w = dowOf(d); return S.missions.filter(m => m.actif && m.jours.includes(w)); };
function weekPoints(ds) {
  const a = weekStart(ds), b = addDays(a, 6); let p = 0;
  for (const e of S.log) if (e.d >= a && e.d <= b && e.st === 'done') { const m = mById(e.mid); if (m) p += m.pts; }
  for (const x of S.moments) if (x.d >= a && x.d <= b) { if (x.type === 'gentil') p += 1; if (x.type === 'crise' && x.calme) p += 1; }
  return p;
}
function evalRewards() {
  const t = today(), dw = dowOf(t), ws = weekStart(t);
  const add = (key, txt) => { if (!S.rewards.some(r => r.key === key)) S.rewards.push({ id: uid(), key, txt, d: t, used: false }); };
  for (const r of S.rules) {
    if (!r.actif || !r.jours.includes(dw)) continue;
    const need = r.missions || [];
    if (!need.length && !r.seuil) continue;
    let ok = true;
    for (const id of need) {
      const e = entry(t, id);
      if (!e || e.st !== 'done') { ok = false; break; }
      if (r.avant && e.at && e.at > r.avant) { ok = false; break; }
    }
    if (ok && r.seuil && weekPoints(t) < r.seuil) ok = false;
    if (ok) add(r.id + ':' + (!need.length ? ws : t), r.alors);
  }
}
const dayMood = d => { const w = S.weather.filter(x => x.d === d); return w.length ? w[w.length - 1] : null; };

// ---------- icônes ----------
const ico = (p, s = 26, sw = 2.2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  home: '<path d="M12 21V11M12 11c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  cloud: '<path d="M7 18h10a4 4 0 000-8 5.5 5.5 0 00-10.5 1.5A3.4 3.4 0 007 18z"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  rules: '<path d="M6 4v8a4 4 0 004 4h8M15 12l3 4-3 4"/><circle cx="6" cy="4" r="1.5"/>', more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  gift: '<path d="M4 10h16v10H4zM3 6h18v4H3zM12 6v14M12 6c-3 0-5-1-4-3 2-1 4 1 4 3zM12 6c3 0 5-1 4-3-2-1-4 1-4 3z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>', back: '<path d="M15 5l-7 7 7 7"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'
};
const INK = '#3A1B6E';
const cloudP = (fill, tr = '') => `<path transform="${tr}" d="M14 36h20a8 8 0 000-16 10.5 10.5 0 00-20.3 2.6A6.8 6.8 0 0014 36z" fill="${fill}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
function wx(k, s = 48) {
  let g;
  if (k === 'soleil') {
    let r = ''; for (let a = 0; a < 8; a++) { const c = Math.cos(a * Math.PI / 4), n = Math.sin(a * Math.PI / 4); r += `<line x1="${(24 + 13 * c).toFixed(1)}" y1="${(24 + 13 * n).toFixed(1)}" x2="${(24 + 19 * c).toFixed(1)}" y2="${(24 + 19 * n).toFixed(1)}" stroke="#F5A300" stroke-width="3" stroke-linecap="round"/>`; }
    g = r + `<circle cx="24" cy="24" r="9" fill="#FFC93C" stroke="${INK}" stroke-width="2"/>`;
  } else if (k === 'nuageux') g = `<circle cx="32" cy="16" r="8" fill="#FFC93C" stroke="${INK}" stroke-width="2"/>` + cloudP('#E3E9FF', 'translate(-2 2)');
  else if (k === 'pluie') g = cloudP('#B8C4E8', 'translate(0 -6)') + [17, 25, 33].map(x => `<line x1="${x}" y1="35" x2="${x - 2}" y2="43" stroke="#2F7BFF" stroke-width="3" stroke-linecap="round"/>`).join('');
  else if (k === 'orage') g = cloudP('#8C7BD1', 'translate(0 -6)') + `<polygon points="27,27 19,38 25,38 22,46 33,32 27,32" fill="#FFC93C" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  else if (k === 'vent') g = '<g fill="none" stroke="#1B9A85" stroke-width="3.5" stroke-linecap="round"><path d="M6 17h22a5 5 0 10-5-5"/><path d="M6 26h30a5 5 0 11-5 5"/><path d="M6 35h15"/></g>';
  else g = cloudP('#D9D2EA', 'translate(0 -7)') + '<g stroke="#8F85B3" stroke-width="3" stroke-linecap="round"><path d="M9 34h30"/><path d="M13 41h22"/></g>';
  return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">${g}</svg>`;
}
const MOODS = [
  { k: 'soleil', l: 'Grand soleil', s: 'Je me sens super bien' }, { k: 'nuageux', l: 'Quelques nuages', s: 'Bof, un peu fatiguée' },
  { k: 'pluie', l: 'Il pleut', s: 'Je suis triste' }, { k: 'orage', l: 'Orage', s: 'Je suis en colère' },
  { k: 'vent', l: 'Du vent', s: 'Ça bouge trop en moi' }, { k: 'brouillard', l: 'Brouillard', s: 'Je suis inquiète ou perdue' }
];
const MCOL = { soleil: '#FFC93C', nuageux: '#9DB1E6', pluie: '#2F7BFF', orage: '#5B2EA6', vent: '#1FB59B', brouillard: '#C9C2D9' };
const mood = k => MOODS.find(m => m.k === k) || MOODS[0];
const TIPS = {
  orage: ['Un orage dans ton cœur ?', [['Respire comme un dragon', "Inspire par le nez en comptant jusqu'à 4, souffle doucement par la bouche jusqu'à 6. Refais 3 fois."], ['Serre un coussin', 'Serre ton coussin ou ton doudou très fort pendant 10 secondes, puis relâche.'], ["Fais sortir l'énergie", '10 sauts de grenouille, ou cours sur place pendant 20 secondes.'], ['Dis-le ou dessine-le', 'Dis « Je suis en colère parce que… » ou dessine ta colère sur une feuille.']]],
  pluie: ['Il pleut dans ton cœur ?', [['Demande un câlin', 'Va chercher un câlin à papa, maman ou à ton doudou.'], ['Mets ta chanson préférée', 'Écoute-la une fois, doucement, avec les yeux fermés.'], ["Bois un grand verre d'eau", 'Bois-le tranquillement, par petites gorgées.'], ['Dessine ou écris', 'Dessine ce qui te rend triste, ou écris un petit mot dessus.']]],
  vent: ['Ça bouge beaucoup en toi ?', [['Bouge pendant une minute', '10 sauts, ou cours sur place.'], ['Fais la statue', 'Reste immobile 20 secondes, puis respire doucement.'], ['Une seule chose', 'Choisis une petite chose à faire et fais seulement celle-là pendant 2 minutes.'], ["Étire-toi", 'Fais-toi toute petite, puis toute grande, 3 fois.']]],
  brouillard: ['Un peu de brouillard ?', [["Dis ce qui t'inquiète", "Même si c'est tout petit, dis-le à voix haute ou à l'oreille d'un grand."], ['Regarde autour de toi', 'Trouve 3 choses que tu vois, 2 que tu entends, 1 que tu touches.'], ['Respire avec le ventre', 'Pose la main sur ton ventre et respire lentement 5 fois.'], ['Parle à un grand', "Tu n'as pas besoin de comprendre pourquoi pour demander de l'aide."]]],
  nuageux: ['Quelques nuages ?', [["Bois un verre d'eau", 'Ça fait du bien quand on est un peu fatiguée.'], ['Fais une pause calme', "5 minutes tranquille, sans écran."], ['Choisis un petit plaisir', 'Un dessin, une musique, un jeu calme.'], ['Dis-le si ça dure', "Si les nuages restent, dis-le à un grand."]]]
};

// ---------- arbre à squishies ----------
const SLOTS = [[62, 22], [38, 40], [86, 40], [62, 48], [30, 64], [94, 64], [46, 66], [78, 66]];
const SCOL = ['#FF8FAB', '#FFFFFF', '#FFC93C', '#9FF0D2', '#FFB48A', '#C8B6FF', '#8FD3FF', '#FFE0F0'];
function blob(x, y, c, i) {
  const ears = i % 3 === 1 ? `<path d="M-8 -6l1-8 6 4zM8 -6l-1-8-6 4z" fill="${c}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` : i % 3 === 2 ? `<ellipse cx="-4" cy="-12" rx="2.6" ry="6" fill="${c}" stroke="${INK}" stroke-width="1.4"/><ellipse cx="4" cy="-12" rx="2.6" ry="6" fill="${c}" stroke="${INK}" stroke-width="1.4"/>` : '';
  return `<g transform="translate(${x} ${y})">${ears}<ellipse rx="9.5" ry="8.5" fill="${c}" stroke="${INK}" stroke-width="1.4"/><circle cx="-3.4" cy="-1" r="1.4" fill="${INK}"/><circle cx="3.4" cy="-1" r="1.4" fill="${INK}"/><circle cx="-6" cy="2.5" r="1.9" fill="#FF6F91" fill-opacity=".55"/><circle cx="6" cy="2.5" r="1.9" fill="#FF6F91" fill-opacity=".55"/><path d="M-1.6 3q1.6 1.7 3.2 0" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/></g>`;
}
function tree(n, size) {
  const b = SLOTS.slice(0, Math.min(n, SLOTS.length)).map((p, i) => blob(p[0], p[1], SCOL[i], i)).join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 124 124" role="img" aria-label="Un arbre avec ${n} squishies"><rect x="54" y="66" width="16" height="50" rx="6" fill="#8A5A3B"/><circle cx="62" cy="46" r="36" fill="#7E55E8"/><circle cx="38" cy="58" r="22" fill="#9A78F5"/><circle cx="88" cy="58" r="22" fill="#9A78F5"/>${b}<rect x="10" y="112" width="104" height="6" rx="3" fill="#B9A0FF"/></svg>`;
}

// ---------- état de l'interface ----------
const ui = { mode: 'child', route: 'home', form: null, modal: null, toast: '', hv: 'sem', hm: 0, hmore: false, sel: null, tipK: null, dtab: 'recues', reqId: null, pinCb: null, hiddenAt: 0 };
const go = r => { ui.route = r; ui.form = null; ui.modal = null; render(); };
let toastT = 0;
function toast(t) { ui.toast = t; clearTimeout(toastT); toastT = setTimeout(() => { ui.toast = ''; const el = $('.toast'); if (el) el.remove(); }, 3200); const el = $('.toast'); if (el) el.remove(); document.body.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${esc(t)}</div>`); }

// ---------- composants ----------
const chip = (label, on, act, data = '', cls = '') => `<button class="chip ${cls}" aria-pressed="${!!on}" data-a="${act}" ${data}>${esc(label)}</button>`;
const sw = (on, act, data, label) => `<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-a="${act}" ${data}></button>`;
const badge = () => `<span class="badge">${ico(I.lock, 16, 2.4)}Espace parents</span>`;
const pHead = (title, sub) => `<div style="margin-bottom:14px">${badge()}<h1 class="title" style="margin-top:8px">${esc(title)}</h1>${sub ? `<p class="subt">${esc(sub)}</p>` : ''}</div>`;
const cHead = (title, sub) => `<div style="margin-bottom:14px"><h1 class="title">${esc(title)}</h1>${sub ? `<p class="subt">${esc(sub)}</p>` : ''}</div>`;
const backBtn = (r, label = 'Retour') => `<button class="btn soft sm" data-a="go" data-r="${r}" style="margin-bottom:12px">${ico(I.back, 20, 2.6)}${label}</button>`;
const dateLabel = ds => ds === today() ? "Aujourd'hui" : fmtDate(ds);

// ---------- écrans enfant ----------
function missionRow(m, d) {
  const e = entry(d, m.id), st = e ? e.st : 'todo';
  const xp = `<span class="xp">+${m.pts} squishy${m.pts > 1 ? 's' : ''}</span>`;
  const done = `<span class="dot done">${ico(I.check, 20, 3.5)}</span>`;
  if (st === 'done') return `<div class="mission"><span class="dot done">${ico(I.check, 20, 3.5)}</span><span class="grow">${esc(m.titre)}</span>${xp}</div>`;
  if (st === 'pending') return `<button class="mission pending" data-a="childTap" data-id="${m.id}"><span class="dot pending">${ico(I.clock, 18, 3)}</span><span class="grow">${esc(m.titre)}<br><span class="small">En attente d'un grand</span></span></button>`;
  const prog = m.subs.length ? `<br><span class="small">${(e ? e.subs : []).filter(Boolean).length} sur ${m.subs.length}</span>` : '';
  return `<button class="mission todo" data-a="childTap" data-id="${m.id}"><span class="dot todo"></span><span class="grow">${esc(m.titre)}${prog}</span>${xp}</button>`;
}
function childHome() {
  const t = today(), ms = missionsFor(t), pts = weekPoints(t), goal = S.settings.goal, n = Math.min(pts, goal);
  const m = dayMood(t), rw = S.rewards.find(r => !r.used);
  const left = goal - pts;
  const nom = S.settings.prenom ? ' ' + esc(S.settings.prenom) : '';
  return `<div class="home">
  <div class="head row between"><div><h1 class="title">Salut${nom} !</h1><p class="subt">${esc(fmtDate(t))}</p></div>
    <button class="btn soft sm" data-a="lock" aria-label="Espace parents">${ico(I.lock, 22)}</button></div>
  <div class="col">
    <div class="card row">${wx(m ? m.k : 'nuageux', 52)}<div class="grow"><p class="small">Ma météo du moment</p><p style="font-family:Fredoka;font-weight:500;font-size:21px">${m ? esc(mood(m.k).l) : 'Pas encore choisie'}</p></div><button class="btn soft sm" data-a="go" data-r="meteo">${m ? 'Changer' : 'Choisir'}</button></div>
    <div class="card soft" style="border-radius:26px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:16px">
      <div class="tablet-only">${tree(n, 190)}</div>
      ${tree(n, 120).replace('<svg', '<svg class="phone-tree"')}
      <p style="font-family:Fredoka;font-weight:500;font-size:22px">${n} squishy${n > 1 ? 's' : ''} sur ${goal}</p>
      <p class="small" style="font-size:15px">${left > 0 ? `Encore ${left} pour gagner 30 min d'écran en plus` : "Objectif de la semaine atteint, bravo !"}</p>
      <div class="bar" style="width:100%"><i style="width:${goal ? Math.min(100, Math.round(n / goal * 100)) : 0}%"></i></div>
    </div>
  </div>
  <div class="col">
    <h2 class="lab" style="margin:0">Mes missions du jour</h2>
    ${ms.length ? ms.map(x => missionRow(x, t)).join('') : '<div class="card">Pas de mission aujourd\'hui. Profite !</div>'}
    ${rw ? `<div class="card vio row" style="gap:12px"><span class="dot done" style="width:40px;height:40px;border-radius:20px;background:var(--viol);color:var(--vio)">${ico(I.gift, 24)}</span><div class="grow"><p class="small">Ma récompense</p><p style="font-family:Fredoka;font-weight:500;font-size:19px">${esc(rw.txt)}</p></div><button class="btn pink sm" data-a="useReward" data-id="${rw.id}">Utiliser</button></div>` : ''}
    <button class="btn pink block" data-a="go" data-r="demandes" style="margin-top:4px">Faire une demande</button>
  </div></div>`;
}
function subsModal(mid) {
  const m = mById(mid), e = entry(today(), mid) || { subs: [] };
  return `<h2 style="font-size:24px;margin-bottom:12px">${esc(m.titre)}</h2><div class="col">${m.subs.map((s, i) => `<button class="mission ${e.subs[i] ? '' : 'todo'}" data-a="subToggle" data-id="${mid}" data-i="${i}"><span class="dot ${e.subs[i] ? 'done' : 'todo'}">${e.subs[i] ? ico(I.check, 20, 3.5) : ''}</span><span class="grow">${esc(s)}</span></button>`).join('')}</div><button class="btn block" style="margin-top:14px" data-a="closeModal">Fermer</button>`;
}
function childMeteo() {
  const cur = ui.sel || (dayMood(today()) || {}).k || null;
  return cHead('Ma météo', 'Quel temps fait-il dans ton cœur ?') +
    `<div class="moods">${MOODS.map(m => `<button class="mood" aria-pressed="${cur === m.k}" data-a="pickMood" data-k="${m.k}">${wx(m.k, 54)}<b>${m.l}</b><span>${m.s}</span></button>`).join('')}</div>
    <label class="f" for="mot">Ajouter un mot, si tu veux (facultatif)</label><input id="mot" type="text" data-f="mot" maxlength="140" value="${esc((ui.form && ui.form.mot) || '')}">
    <button class="btn pink block" style="margin-top:14px" data-a="saveMood" ${cur ? '' : 'disabled'}>Valider ma météo</button>`;
}
function conseils() {
  const k = ui.tipK || 'nuageux', [ttl, tips] = TIPS[k];
  return `<div class="row" style="margin-bottom:14px"><span class="dot" style="width:64px;height:64px;border-radius:32px;background:#fff">${wx(k, 46)}</span><div><h1 class="title" style="font-size:26px">${ttl}</h1><p class="subt">Choisis un petit conseil, un seul suffit</p></div></div>
  <div class="col">${tips.map((t, i) => `<div class="tip"><span class="n">${i + 1}</span><div><h3>${esc(t[0])}</h3><p>${esc(t[1])}</p></div></div>`).join('')}</div>
  <div class="col" style="margin-top:14px"><button class="btn pink block" data-a="betterMood">Ça va mieux !</button><button class="btn soft block" data-a="talkMood">Je veux en parler à un grand</button></div>`;
}
function histoView(parent) {
  const t = today(), tabs = [['sem', 'Semaine'], ['mois', 'Mois'], ['six', '6 mois']];
  let body = '';
  if (ui.hv === 'sem') {
    const ws = weekStart(t);
    body += `<div class="card"><p class="lab" style="margin:0 0 8px 4px">Cette semaine</p><div style="display:flex">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(ws, i), m = dayMood(d); return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;border-radius:14px;padding:4px 0;${d === t ? 'background:var(--viol)' : ''}"><span class="small">${DL[i]}</span>${m ? wx(m.k, 34) : '<span style="height:34px;line-height:34px;color:var(--sub)">–</span>'}</div>`; }).join('')}</div></div>
    <h2 class="lab">Semaines précédentes</h2><div class="card col" style="gap:10px">${(() => { let o = ''; const nb = ui.hmore ? 26 : 8; for (let w = 1; w <= nb; w++) { const a = addDays(ws, -7 * w); o += `<div class="weekrow"><span class="l">${shortWeek(a)}</span><div class="c">${[0, 1, 2, 3, 4, 5, 6].map(i => { const m = dayMood(addDays(a, i)); return `<i style="background:${m ? MCOL[m.k] : '#EEE7F7'}" title="${m ? esc(mood(m.k).l) : 'pas de météo'}"></i>`; }).join('')}</div></div>`; } return o; })()}</div>
    ${ui.hmore ? '' : '<button class="btn soft block" style="margin-top:10px" data-a="hmore">Voir jusqu\'à 6 mois</button>'}`;
  } else if (ui.hv === 'mois') {
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + ui.hm);
    const y = base.getFullYear(), mo = base.getMonth(), first = new Date(y, mo, 1), nd = new Date(y, mo + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    let cells = DL.map(d => `<div style="min-height:24px">${d}</div>`).join('') + '<div></div>'.repeat(lead);
    for (let d = 1; d <= nd; d++) { const ds = `${y}-${pad(mo + 1)}-${pad(d)}`, m = dayMood(ds); cells += `<div style="background:#fff">${m ? wx(m.k, 26) : ''}<span>${d}</span></div>`; }
    body += `<div class="row between" style="margin-bottom:8px"><button class="btn soft sm" data-a="hmonth" data-n="-1" aria-label="Mois précédent">${ico(I.back, 20, 2.6)}</button><h2 style="font-size:22px">${MONTHS[mo]} ${y}</h2><button class="btn soft sm" data-a="hmonth" data-n="1" aria-label="Mois suivant" ${ui.hm >= 0 ? 'disabled' : ''} style="transform:scaleX(-1)">${ico(I.back, 20, 2.6)}</button></div><div class="cal">${cells}</div>`;
  } else {
    const rows = []; const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1), y = d.getFullYear(), mo = d.getMonth(), nd = new Date(y, mo + 1, 0).getDate(), c = {};
      for (let k = 1; k <= nd; k++) { const m = dayMood(`${y}-${pad(mo + 1)}-${pad(k)}`); if (m) c[m.k] = (c[m.k] || 0) + 1; }
      rows.push([MS[mo], c]);
    }
    body += `<div class="card col" style="gap:12px">${rows.map(([l, c]) => { const tot = Object.values(c).reduce((a, b) => a + b, 0); return `<div class="row"><span style="width:44px;font-size:15px">${l}</span><div class="stack">${tot ? MOODS.filter(m => c[m.k]).map(m => `<i style="flex:${c[m.k]};background:${MCOL[m.k]}" title="${esc(m.l)} : ${c[m.k]} jour(s)"></i>`).join('') : '<i style="flex:1;background:#EEE7F7"></i>'}</div></div>`; }).join('')}</div>`;
  }
  const leg = `<div class="legend" style="margin-top:14px">${MOODS.map(m => `<div>${wx(m.k, 26)}<span>${m.l}</span></div>`).join('')}</div>`;
  let extra = '';
  if (parent) {
    const list = S.weather.filter(w => w.parler || w.mot).slice(-8).reverse();
    extra = `<h2 class="lab">Mots et demandes de parole</h2>${list.length ? `<div class="col">${list.map(w => `<div class="card row">${wx(w.k, 34)}<div class="grow"><p class="small">${esc(dateLabel(w.d))} à ${esc(w.t)}${w.parler ? ' · veut en parler' : ''}</p><p>${esc(w.mot || mood(w.k).l)}</p></div></div>`).join('')}</div>` : '<p class="small">Rien pour le moment.</p>'}`;
  }
  return (parent ? pHead('Météo des humeurs') : cHead('Ma météo', 'Cette semaine et les précédentes')) + `<div class="wrap" style="margin-bottom:14px">${tabs.map(([k, l]) => chip(l, ui.hv === k, 'hv', `data-k="${k}"`)).join('')}</div>` + body + leg + extra;
}
function childDemandes() {
  const list = S.requests.filter(r => !r.del).slice().reverse();
  const card = r => {
    const pill = r.st === 'oui' ? '<span class="pill ok">Oui !</span>' : r.st === 'non' ? '<span class="pill later">Pas ce soir</span>' : r.st === 'plus' ? '<span class="pill later">Plus tard</span>' : '<span class="pill" style="background:#9A8CC0">En attente</span>';
    return `<div class="card ${r.st === 'oui' ? 'vio' : r.st === 'pending' ? '' : 'pink'}"><p class="small">Ta demande · ${esc(dateLabel(r.d))}</p><div class="row between" style="margin:2px 0 8px;align-items:flex-start"><p style="font-family:Fredoka;font-weight:500;font-size:20px;line-height:1.2">${esc(r.txt)}</p>${pill}</div>${r.raison ? `<p style="line-height:1.4">${esc(r.raison)}</p>` : ''}${r.cond ? `<p style="line-height:1.4;color:#A8186B;margin-top:4px">Pour un oui : ${esc(r.cond)}</p>` : ''}${r.st === 'pending' ? '<p class="small">Un grand va te répondre.</p>' : ''}</div>`;
  };
  return cHead('Mes demandes', "On t'explique toujours la réponse") + `<div class="col">${list.length ? list.map(card).join('') : '<div class="card">Tu n\'as pas encore fait de demande.</div>'}<button class="btn pink block" data-a="newReq">Faire une demande</button></div>`;
}

// ---------- écrans parents ----------
function pValider() {
  const t = today(), ms = missionsFor(t);
  const gained = ms.reduce((a, m) => { const e = entry(t, m.id); return a + (e && e.st === 'done' ? m.pts : 0); }, 0) + S.moments.filter(x => x.d === t).reduce((a, x) => a + (x.type === 'gentil' ? 1 : (x.type === 'crise' && x.calme ? 1 : 0)), 0);
  const row = m => {
    const e = entry(t, m.id), st = e ? e.st : 'todo';
    const subs = m.subs.length ? `<div class="wrap">${m.subs.map((s, i) => `<span class="pill ${e && e.subs[i] ? 'ok' : 'later'}">${esc(s)}</span>`).join('')}</div>` : '';
    return `<div class="card col" style="gap:8px;${st === 'pending' ? 'border:3px solid var(--vio)' : ''}"><div class="row between"><span style="font-size:17px">${esc(m.titre)}</span><span style="color:var(--pink);font-size:15px">+${m.pts}</span></div>
      ${st === 'pending' ? `<p class="small">Elle dit l'avoir fait à ${esc(e.at)}${m.avant ? ` (horaire : avant ${esc(m.avant)})` : ''}</p>` : ''}${subs}
      <div class="row"><button class="chip grow" aria-pressed="${st === 'done'}" data-a="vSet" data-id="${m.id}" data-s="done" style="border-radius:14px">Fait</button><button class="chip grow pk" aria-pressed="${st === 'skip'}" data-a="vSet" data-id="${m.id}" data-s="skip" style="border-radius:14px">Pas aujourd'hui</button></div></div>`;
  };
  return pHead('Valider la journée', fmtDate(t)) + `<div class="col">${ms.length ? ms.map(row).join('') : '<div class="card">Aucune mission prévue aujourd\'hui.</div>'}</div>
  <div class="row" style="margin-top:14px"><p class="grow">${gained} squishy${gained > 1 ? 's' : ''} gagné${gained > 1 ? 's' : ''} aujourd'hui.</p><button class="btn sm" data-a="seeTree">Voir son arbre</button></div>`;
}
function pMissions() {
  const rows = S.missions.map(m => `<div class="card row" style="padding:4px 6px 4px 14px"><button class="grow" data-a="editMission" data-id="${m.id}" style="background:none;border:0;text-align:left;min-height:48px;padding:0"><span style="font-size:17px;display:block">${esc(m.titre)}</span><span class="small">${joursLabel(m.jours)}${m.avant ? ' · avant ' + m.avant : ''}${m.subs.length ? ' · ' + m.subs.length + ' gestes' : ''}</span></button><span style="color:var(--pink);font-size:14px">+${m.pts}</span>${sw(m.actif, 'toggleMission', `data-id="${m.id}"`, 'Activer ' + m.titre)}</div>`).join('');
  const nAct = S.missions.filter(m => m.actif).length;
  return pHead('Missions à faire', '3 à 4 par jour, pas plus') + `<div class="col" style="gap:6px">${rows}</div>
  ${nAct > 5 ? `<p class="small" style="margin-top:8px">${nAct} missions actives : c'est beaucoup. Désactive-en pour garder 3 à 4 par jour.</p>` : ''}
  <button class="btn soft block" style="margin-top:12px" data-a="editMission" data-id="">${ico(I.plus, 22, 3)}Ajouter une mission</button>
  <div class="card vio" style="margin-top:14px"><p class="lab" style="margin:0 0 8px">Gentillesse : noter un moment</p><div class="row"><button class="btn pink grow sm" data-a="momentStart" data-k="gentil">Super gentille</button><button class="btn ink grow sm" data-a="momentStart" data-k="crise">Une crise</button></div></div>`;
}
function missionForm() {
  const f = ui.form;
  return backBtn('p-missions') + `<h1 class="title" style="font-size:26px">${f.id ? 'Modifier la mission' : 'Nouvelle mission'}</h1>
  <label class="f" for="f-titre">Mission</label><input id="f-titre" type="text" data-f="titre" value="${esc(f.titre)}" maxlength="60">
  <label class="f">Squishies gagnés</label><div class="wrap">${[1, 2, 3, 4].map(n => chip(String(n), f.pts === n, 'fSet', `data-k="pts" data-v="${n}"`)).join('')}</div>
  <label class="f">Jours</label><div class="wrap">${DL.map((d, i) => chip(d + ' ' + DAYFULL[i].slice(1, 3), f.jours.includes(i + 1), 'fDay', `data-v="${i + 1}"`)).join('')}</div>
  <div class="row between" style="margin-top:12px"><span>Horaire à respecter</span>${sw(f.horaire, 'fToggle', 'data-k="horaire"', 'Horaire à respecter')}</div>
  ${f.horaire ? `<label class="f" for="f-avant">Avant</label><input id="f-avant" type="time" data-f="avant" value="${esc(f.avant || '18:00')}">` : ''}
  <label class="f" for="f-subs">Gestes à cocher (un par ligne, facultatif). Ex : routine hygiène</label><textarea id="f-subs" data-f="subs">${esc(f.subs)}</textarea>
  <div class="row between" style="margin-top:12px"><span>Mission active</span>${sw(f.actif, 'fToggle', 'data-k="actif"', 'Mission active')}</div>
  <div class="col" style="margin-top:16px"><button class="btn block" data-a="saveMission">Enregistrer</button>${f.id ? `<button class="btn line block" data-a="delMission">${ico(I.trash, 20)}Supprimer cette mission</button>` : ''}</div>`;
}
function pRegles() {
  const rows = S.rules.map(r => `<div class="card row" style="padding:4px 6px 4px 14px"><button class="grow" data-a="editRule" data-id="${r.id}" style="background:none;border:0;text-align:left;min-height:52px;padding:0"><span style="font-size:17px;display:block">${esc(r.nom)}</span><span class="small">Si ${r.missions.length ? r.missions.map(id => (mById(id) || { titre: '?' }).titre).join(' + ') : r.seuil + ' squishies dans la semaine'}${r.avant ? ' avant ' + r.avant : ''} · ${joursLabel(r.jours)}<br>Alors : ${esc(r.alors)}</span></button>${sw(r.actif, 'toggleRule', `data-id="${r.id}"`, 'Activer ' + r.nom)}</div>`).join('');
  return pHead('Règles', 'Si ça, alors ça') + `<div class="col" style="gap:8px">${rows}</div><button class="btn soft block" style="margin-top:12px" data-a="editRule" data-id="">${ico(I.plus, 22, 3)}Nouvelle règle</button>`;
}
const ALORS = ["+30 min d'écran", 'Une série le soir', 'Choisir le dessert', 'Soirée film', 'Un moment avec papa ou maman'];
function ruleForm() {
  const f = ui.form;
  return backBtn('p-regles') + `<h1 class="title" style="font-size:26px">${f.id ? 'Modifier la règle' : 'Nouvelle règle'}</h1>
  <label class="f" for="f-nom">Nom de la règle</label><input id="f-nom" type="text" data-f="nom" value="${esc(f.nom)}" maxlength="60">
  <label class="f">SI toutes ces missions sont faites</label><div class="wrap">${S.missions.map(m => chip(m.titre, f.missions.includes(m.id), 'fMission', `data-v="${m.id}"`)).join('')}</div>
  <label class="f" for="f-seuil">OU SI le nombre de squishies de la semaine atteint (0 = pas utilisé)</label><input id="f-seuil" type="number" min="0" max="30" data-f="seuil" value="${f.seuil || 0}">
  <label class="f">Jours concernés</label><div class="wrap">${DL.map((d, i) => chip(d + ' ' + DAYFULL[i].slice(1, 3), f.jours.includes(i + 1), 'fDay', `data-v="${i + 1}"`)).join('')}</div>
  <div class="row between" style="margin-top:12px"><span>Horaire à respecter</span>${sw(f.horaire, 'fToggle', 'data-k="horaire"', 'Horaire à respecter')}</div>
  ${f.horaire ? `<label class="f" for="f-avant">Avant</label><input id="f-avant" type="time" data-f="avant" value="${esc(f.avant || '18:00')}">` : ''}
  <label class="f">ALORS elle a droit à</label><div class="wrap">${ALORS.map(a => chip(a, f.alors === a, 'fSet', `data-k="alors" data-v="${esc(a)}"`, 'pk')).join('')}</div>
  <input type="text" data-f="alors" value="${esc(f.alors)}" placeholder="ou écris ta récompense" maxlength="80" style="margin-top:8px" aria-label="Récompense">
  <div class="row between" style="margin-top:12px"><span>Règle active</span>${sw(f.actif, 'fToggle', 'data-k="actif"', 'Règle active')}</div>
  <div class="col" style="margin-top:16px"><button class="btn block" data-a="saveRule">Enregistrer</button>${f.id ? `<button class="btn line block" data-a="delRule">${ico(I.trash, 20)}Supprimer cette règle</button>` : ''}</div>`;
}
function pDemandes() {
  const tabs = `<div class="wrap" style="margin-bottom:12px">${chip('Reçues', ui.dtab === 'recues', 'dtab', 'data-k="recues"')}${chip('Menu de demandes', ui.dtab === 'menu', 'dtab', 'data-k="menu"')}</div>`;
  if (ui.dtab === 'menu') return pHead('Demandes de ta fille') + tabs + `<p class="small" style="margin-bottom:10px">Ce qu'elle peut demander.</p><div class="col" style="gap:6px">${S.menu.map((m, i) => `<div class="card row" style="padding:4px 6px 4px 14px"><span class="grow">${esc(m)}</span><button class="btn soft sm" data-a="delMenu" data-i="${i}" aria-label="Retirer ${esc(m)}">${ico(I.trash, 18)}</button></div>`).join('')}</div><label class="f" for="newmenu">Ajouter une demande possible</label><div class="row"><input id="newmenu" type="text" maxlength="60" class="grow"><button class="btn sm" data-a="addMenu">Ajouter</button></div>`;
  const list = S.requests.filter(r => !r.del).slice().reverse();
  return pHead('Demandes de ta fille') + tabs + `<div class="col">${list.length ? list.map(r => `<div class="card col" style="gap:6px"><div class="row between" style="align-items:flex-start"><span style="font-family:Fredoka;font-weight:500;font-size:18px;line-height:1.2">${esc(r.txt)}</span><span class="pill ${r.st === 'oui' ? 'ok' : r.st === 'pending' ? '' : 'later'}" ${r.st === 'pending' ? '' : ''}>${{ pending: 'À traiter', oui: 'Oui', non: 'Pas ce soir', plus: 'Plus tard' }[r.st]}</span></div><p class="small">${esc(dateLabel(r.d))} à ${esc(r.t || '')}${r.raison ? ' · ' + esc(r.raison) : ''}</p>${r.st === 'pending' ? `<button class="btn sm" data-a="reply" data-id="${r.id}" style="align-self:flex-start">Répondre</button>` : `<button class="btn soft sm" data-a="reply" data-id="${r.id}" style="align-self:flex-start">Modifier la réponse</button>`}<button class="btn line sm" data-a="delReq" data-id="${r.id}" style="align-self:flex-start">${ico(I.trash, 18)}Supprimer</button></div>`).join('') : '<div class="card">Aucune demande pour le moment.</div>'}</div>`;
}
const RAISONS = ['Devoirs pas finis', "Assez d'écran aujourd'hui", 'Heure du coucher', 'Autre'];
const CONDS = ['Devoirs avant 18 h', 'Chambre rangée', 'Demain, si journée calme'];
function replyForm() {
  const r = S.requests.find(x => x.id === ui.reqId), f = ui.form, t = today(), ms = missionsFor(t);
  const done = ms.filter(m => { const e = entry(t, m.id); return e && e.st === 'done'; }).length;
  const st = (v, l) => `<div class="card" style="flex:1;text-align:center;padding:8px 6px"><p style="font-family:Fredoka;font-weight:500;font-size:20px">${v}</p><p class="small" style="font-size:13px;line-height:1.2">${l}</p></div>`;
  return backBtn('p-demandes') + `<h1 class="title" style="font-size:26px">Répondre à une demande</h1>
  <div class="card pink" style="margin-top:10px"><p class="small">Elle demande</p><p style="font-family:Fredoka;font-weight:500;font-size:21px;line-height:1.2">${esc(r.txt)}</p></div>
  <div class="row" style="margin-top:10px;align-items:stretch">${st(done + ' / ' + ms.length, 'missions faites')}${st(weekPoints(t), 'squishies / semaine')}</div>
  <h2 class="lab">Ta réponse</h2><div class="row"><button class="chip grow" aria-pressed="${f.st === 'oui'}" data-a="fSet" data-k="st" data-v="oui" style="border-radius:16px;min-height:52px">Oui</button><button class="chip grow pk" aria-pressed="${f.st === 'non'}" data-a="fSet" data-k="st" data-v="non" style="border-radius:16px;min-height:52px">Pas ce soir</button><button class="chip grow" aria-pressed="${f.st === 'plus'}" data-a="fSet" data-k="st" data-v="plus" style="border-radius:16px;min-height:52px">Plus tard</button></div>
  <h2 class="lab">Pourquoi</h2><div class="wrap">${RAISONS.map(x => chip(x, f.raison === x, 'fSet', `data-k="raison" data-v="${esc(x)}"`)).join('')}</div>
  <input type="text" data-f="raison" value="${esc(f.raison)}" placeholder="ou écris la raison" maxlength="120" style="margin-top:8px" aria-label="Raison">
  <h2 class="lab">Pour avoir un oui</h2><div class="wrap">${CONDS.map(x => chip(x, f.cond === x, 'fSet', `data-k="cond" data-v="${esc(x)}"`)).join('')}</div>
  <input type="text" data-f="cond" value="${esc(f.cond)}" placeholder="ou écris la condition" maxlength="120" style="margin-top:8px" aria-label="Condition">
  <button class="btn block" style="margin-top:16px" data-a="sendReply">Envoyer la réponse</button>`;
}
const TRIGS = ['Un refus', 'Fatigue', 'Écran coupé', 'Devoirs', 'Autre'], AIDES = ['Un câlin', 'Moment calme', 'Respirer', 'Bouger'];
function pMoments() {
  const f = ui.form;
  const recent = S.moments.slice(-8).reverse();
  let form = '';
  if (f && f.type === 'gentil') form = `<div class="card col" style="margin-top:12px"><p class="lab" style="margin:0">Moment spécialement gentil</p><label class="f" for="f-note">Ce qu'elle a fait (facultatif)</label><input id="f-note" type="text" data-f="note" value="${esc(f.note)}" maxlength="120"><button class="btn pink block" data-a="saveMoment">Enregistrer : +1 squishy</button></div>`;
  if (f && f.type === 'crise') form = `<div class="card col" style="margin-top:12px"><p class="lab" style="margin:0">Grosse crise : aucun squishy perdu</p><label class="f">Ce qui l'a déclenchée</label><div class="wrap">${TRIGS.map(x => chip(x, f.trig === x, 'fSet', `data-k="trig" data-v="${esc(x)}"`)).join('')}</div><label class="f">Ce qui a aidé</label><div class="wrap">${AIDES.map(x => chip(x, f.aide.includes(x), 'fAide', `data-v="${esc(x)}"`)).join('')}</div><div class="row between" style="margin-top:8px"><span>Retour au calme réussi : +1 squishy</span>${sw(f.calme, 'fToggle', 'data-k="calme"', 'Retour au calme réussi')}</div><button class="btn block" data-a="saveMoment">Enregistrer</button></div>`;
  return backBtn('p-plus') + pHead('Gentillesse et crises', 'Repérer les bons moments et comprendre les difficiles') +
    `<div class="col"><button class="btn pink block" style="min-height:72px;justify-content:flex-start" data-a="momentStart" data-k="gentil">${ico(I.heart, 28, 2.4)}Moment spécialement gentil</button><button class="btn ink block" style="min-height:72px;justify-content:flex-start" data-a="momentStart" data-k="crise">${wx('orage', 34)}Grosse crise</button></div>` + form +
    `<h2 class="lab">Derniers moments</h2><div class="col" style="gap:6px">${recent.length ? recent.map(x => `<div class="card row">${x.type === 'gentil' ? `<span style="color:var(--pink)">${ico(I.heart, 24)}</span>` : wx('orage', 30)}<div class="grow"><p class="small">${esc(dateLabel(x.d))} à ${esc(x.t)}</p><p>${x.type === 'gentil' ? 'Moment gentil' + (x.note ? ' : ' + esc(x.note) : '') : 'Crise' + (x.trig ? ' · ' + esc(x.trig) : '') + (x.aide.length ? ' · a aidé : ' + esc(x.aide.join(', ')) : '') + (x.calme ? ' · retour au calme' : '')}</p></div></div>`).join('') : '<p class="small">Rien noté pour le moment.</p>'}</div>`;
}
function pPlus() {
  const item = (r, ic, t, s) => `<button class="card row" data-a="go" data-r="${r}" style="width:100%;border:0;text-align:left;min-height:64px"><span style="color:var(--vio)">${ico(ic, 28)}</span><span class="grow"><span style="display:block;font-size:17px">${t}</span><span class="small">${s}</span></span></button>`;
  return pHead('Plus') + `<div class="col">${item('p-moments', I.heart, 'Gentillesse et crises', 'Noter un moment')}${item('p-meteo', I.cloud, 'Météo des humeurs', 'Historique et mots')}${item('p-reglages', I.gear, 'Réglages', 'Prénom, code, synchronisation')}<button class="btn line block" data-a="unlock" style="margin-top:6px">Quitter l'espace parents</button></div>`;
}
function pReglages() {
  const s = S.settings;
  return backBtn('p-plus') + pHead('Réglages') +
    `<label class="f" for="s-prenom">Prénom de ta fille</label><input id="s-prenom" type="text" data-s="prenom" value="${esc(s.prenom)}" maxlength="30">
    <button class="btn soft block" style="margin-top:14px" data-a="changePin">Changer le code parents</button>
    <h2 class="lab">Synchronisation (Google Sheet)</h2><p class="small" style="margin-bottom:6px">Facultatif. Voir l'onglet Aide du Google Sheet pour obtenir l'adresse.</p>
    <label class="f" for="s-url">Adresse du script</label><input id="s-url" type="text" data-s="syncUrl" value="${esc(s.syncUrl)}" placeholder="https://script.google.com/macros/s/.../exec" autocapitalize="off" spellcheck="false">
    <label class="f" for="s-key">Mot de passe de synchronisation</label><input id="s-key" type="password" data-s="syncKey" value="${esc(s.syncKey)}" autocomplete="off">
    <button class="btn block" style="margin-top:12px" data-a="syncBtn">Synchroniser maintenant</button><p class="small" id="syncmsg" style="margin-top:6px">${s.syncedRev ? 'Dernière synchronisation : ' + new Date(s.syncedRev).toLocaleString('fr-FR') : 'Pas encore synchronisé.'}</p>
    <h2 class="lab">Sauvegarde sur cet appareil</h2><div class="col"><button class="btn soft block" data-a="exportData">Exporter les données (fichier)</button><label class="btn soft block" style="cursor:pointer">Importer un fichier<input type="file" accept="application/json" data-a="importData" hidden></label><button class="btn line block" data-a="resetData">Tout effacer sur cet appareil</button></div>
    <p class="small" style="margin-top:14px">Les données restent sur l'appareil. Le code parents est un garde-fou pour les enfants, pas une protection forte.</p>`;
}

// ---------- fenêtres ----------
function modalHTML() {
  const m = ui.modal; if (!m) return '';
  let b = '';
  if (m.type === 'subs') b = subsModal(m.mid);
  else if (m.type === 'pin' || m.type === 'pinSet') b = `<h2 style="font-size:24px">${m.type === 'pin' ? 'Code parents' : (m.change ? 'Nouveau code parents' : 'Choisis un code parents')}</h2><p class="subt">${m.type === 'pin' ? 'Entre ton code à 4 chiffres.' : '4 chiffres. Il protège l\'espace parents.'}</p><input id="pin1" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" style="margin-top:12px;text-align:center;font-size:26px;letter-spacing:8px" aria-label="Code">${m.type === 'pinSet' ? '<input id="pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" style="margin-top:8px;text-align:center;font-size:26px;letter-spacing:8px" aria-label="Confirmer le code">' : ''}${m.err ? `<p style="color:var(--pink);margin-top:8px">${esc(m.err)}</p>` : ''}<div class="row" style="margin-top:14px"><button class="btn line grow" data-a="closeModal">Annuler</button><button class="btn grow" data-a="pinOk">Valider</button></div>`;
  else if (m.type === 'newReq') b = `<h2 style="font-size:24px;margin-bottom:12px">Que veux-tu demander ?</h2><div class="col">${S.menu.map((x, i) => `<button class="chip" style="text-align:left;border-radius:16px;min-height:52px" data-a="makeReq" data-i="${i}" aria-pressed="false">${esc(x)}</button>`).join('')}<input id="reqfree" type="text" placeholder="Autre chose…" maxlength="80" aria-label="Autre demande"><button class="btn pink block" data-a="makeReqFree">Envoyer cette demande</button><button class="btn line block" data-a="closeModal">Annuler</button></div>`;
  else if (m.type === 'confirm') b = `<h2 style="font-size:24px">${esc(m.title)}</h2><p class="subt">${esc(m.text)}</p><div class="row" style="margin-top:14px"><button class="btn line grow" data-a="closeModal">Annuler</button><button class="btn pink grow" data-a="confirmOk">Oui</button></div>`;
  return `<div class="overlay" data-a="overlay"><div class="sheet" role="dialog" aria-modal="true">${b}</div></div>`;
}

// ---------- rendu ----------
const NAV_C = [['home', 'Aujourd\'hui', I.home], ['demandes', 'Demandes', I.chat], ['meteo', 'Météo', I.cloud]];
const NAV_P = [['p-valider', 'Valider', I.check], ['p-missions', 'À faire', I.list], ['p-regles', 'Règles', I.rules], ['p-demandes', 'Demandes', I.chat], ['p-plus', 'Plus', I.more]];
function currentNav() {
  const r = ui.route;
  if (ui.mode === 'child') return ['home', 'demandes', 'meteo'].includes(r) ? r : r === 'conseils' || r === 'histo' ? 'meteo' : 'home';
  if (['p-edit-mission'].includes(r)) return 'p-missions';
  if (['p-edit-regle'].includes(r)) return 'p-regles';
  if (r === 'p-reponse') return 'p-demandes';
  if (['p-moments', 'p-meteo', 'p-reglages'].includes(r)) return 'p-plus';
  return r;
}
function screen() {
  const r = ui.route;
  switch (r) {
    case 'home': return childHome(); case 'meteo': return childMeteo(); case 'conseils': return conseils(); case 'histo': return histoView(false); case 'demandes': return childDemandes();
    case 'p-valider': return pValider(); case 'p-missions': return pMissions(); case 'p-edit-mission': return missionForm(); case 'p-regles': return pRegles(); case 'p-edit-regle': return ruleForm();
    case 'p-demandes': return pDemandes(); case 'p-reponse': return replyForm(); case 'p-moments': return pMoments(); case 'p-meteo': return backBtn('p-plus') + histoView(true); case 'p-plus': return pPlus(); case 'p-reglages': return pReglages();
  }
  return childHome();
}
function render() {
  const app = $('#app'), old = app.querySelector('.main'), keep = old && old.dataset.r === ui.route ? old.scrollTop : 0;
  const items = ui.mode === 'child' ? NAV_C : NAV_P, cur = currentNav();
  let body = screen();
  if (ui.mode === 'child' && ui.route === 'meteo') body += `<button class="btn soft block" style="margin-top:12px" data-a="go" data-r="histo">Voir mon historique</button>`;
  app.innerHTML = `<div class="shell"><main class="main" data-r="${ui.route}" id="main">${body}</main><nav class="nav" aria-label="Navigation">${items.map(([r, l, ic]) => `<button data-a="go" data-r="${r}" ${r === cur ? 'aria-current="page"' : ''}>${ico(ic, 26)}${l}</button>`).join('')}</nav></div>${modalHTML()}`;
  const mn = $('#main'); if (mn) mn.scrollTop = keep;
  if (ui.modal && (ui.modal.type === 'pin' || ui.modal.type === 'pinSet')) { const p = $('#pin1'); if (p) p.focus(); }
}

// ---------- code parents ----------
async function hash(pin, salt) {
  if (window.crypto && crypto.subtle) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + pin)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); }
  let h = 5381; for (const c of salt + pin) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'x' + h;
}
function askPin(cb) { ui.pinCb = cb; ui.modal = { type: S.settings.pinHash ? 'pin' : 'pinSet' }; render(); }

// ---------- actions ----------
const A = {
  go: d => { ui.route = d.r; ui.form = null; ui.modal = null; if (d.r === 'meteo') ui.sel = null; render(); },
  lock: () => askPin(() => { ui.mode = 'parent'; ui.route = 'p-valider'; render(); }),
  unlock: () => { ui.mode = 'child'; ui.route = 'home'; ui.form = null; render(); },
  seeTree: () => A.unlock(),
  closeModal: () => { ui.modal = null; ui.pinCb = null; render(); },
  confirmOk: () => { const cb = ui.modal && ui.modal.cb; ui.modal = null; render(); if (cb) cb(); },
  childTap: d => {
    const t = today(), m = mById(d.id), e = entry(t, d.id);
    if (e && e.st === 'done') return;
    if (e && e.st === 'pending') { setEntry(t, d.id, { st: 'todo', at: '' }); save(); render(); return; }
    if (m.subs.length) { ui.modal = { type: 'subs', mid: d.id }; render(); return; }
    setEntry(t, d.id, { st: 'pending', at: hm() }); save(); render(); toast("C'est noté ! Un grand va valider.");
  },
  subToggle: d => {
    const t = today(), m = mById(d.id), e = setEntry(t, d.id, {}), i = Number(d.i);
    e.subs = m.subs.map((_, k) => !!e.subs[k]); e.subs[i] = !e.subs[i];
    if (e.subs.every(Boolean)) { e.st = 'pending'; e.at = hm(); ui.modal = null; toast("Bravo ! Un grand va valider."); } else if (e.st === 'pending') { e.st = 'todo'; e.at = ''; }
    save(); render();
  },
  useReward: d => askPin(() => { const r = S.rewards.find(x => x.id === d.id); if (r) { r.used = true; r.ud = today(); save(); render(); toast('Profite bien !'); } }),
  pickMood: d => { ui.sel = d.k; render(); },
  saveMood: () => {
    const k = ui.sel || (dayMood(today()) || {}).k; if (!k) return;
    S.weather.push({ d: today(), t: hm(), k, mot: ((ui.form && ui.form.mot) || '').trim(), parler: false }); save(); ui.sel = null; ui.form = null;
    if (k === 'soleil') { ui.route = 'home'; render(); toast('Super !'); } else { ui.tipK = k; ui.route = 'conseils'; render(); }
  },
  betterMood: () => { ui.route = 'home'; render(); toast('Content que ça aille mieux !'); },
  talkMood: () => { const w = dayMood(today()); if (w) { w.parler = true; save(); } ui.route = 'home'; render(); toast("Va voir un grand, il t'écoute."); },
  hv: d => { ui.hv = d.k; render(); }, hmore: () => { ui.hmore = true; render(); }, hmonth: d => { ui.hm = Math.min(0, ui.hm + Number(d.n)); render(); },
  newReq: () => { ui.modal = { type: 'newReq' }; render(); },
  makeReq: d => addReq(S.menu[Number(d.i)]),
  makeReqFree: () => { const v = ($('#reqfree').value || '').trim(); if (v) addReq(v); else toast('Écris ta demande'); },
  // parents
  vSet: d => {
    const t = today(), m = mById(d.id), e = entry(t, d.id), before = S.rewards.length;
    if (e && e.st === d.s) setEntry(t, d.id, { st: 'todo', at: '' });
    else if (d.s === 'done') setEntry(t, d.id, { st: 'done', at: (e && e.at) || hm(), subs: m.subs.map(() => true) });
    else setEntry(t, d.id, { st: 'skip' });
    evalRewards(); save(); render();
    if (S.rewards.length > before) toast('Récompense débloquée : ' + S.rewards[S.rewards.length - 1].txt);
  },
  toggleMission: d => { const m = mById(d.id); m.actif = !m.actif; save(); render(); },
  editMission: d => {
    const m = d.id ? mById(d.id) : null;
    ui.form = m ? { id: m.id, titre: m.titre, pts: m.pts, jours: m.jours.slice(), horaire: !!m.avant, avant: m.avant, subs: m.subs.join('\n'), actif: m.actif } : { id: '', titre: '', pts: 1, jours: [1, 2, 3, 4, 5, 6, 7], horaire: false, avant: '', subs: '', actif: true };
    ui.route = 'p-edit-mission'; render();
  },
  saveMission: () => {
    const f = ui.form, titre = (f.titre || '').trim(); if (!titre) return toast('Écris le nom de la mission');
    if (!f.jours.length) return toast('Choisis au moins un jour');
    const o = { titre, pts: f.pts, jours: f.jours.slice().sort(), avant: f.horaire ? (f.avant || '18:00') : '', subs: (f.subs || '').split('\n').map(x => x.trim()).filter(Boolean), actif: f.actif };
    if (f.id) Object.assign(mById(f.id), o); else S.missions.push(Object.assign({ id: 'm' + uid() }, o));
    save(); ui.form = null; ui.route = 'p-missions'; render();
  },
  delMission: () => { const id = ui.form.id; ui.modal = { type: 'confirm', title: 'Supprimer cette mission ?', text: "L'historique déjà validé est conservé.", cb: () => { S.missions = S.missions.filter(m => m.id !== id); S.rules.forEach(r => r.missions = r.missions.filter(x => x !== id)); save(); ui.form = null; ui.route = 'p-missions'; render(); } }; render(); },
  toggleRule: d => { const r = S.rules.find(x => x.id === d.id); r.actif = !r.actif; save(); render(); },
  editRule: d => {
    const r = d.id ? S.rules.find(x => x.id === d.id) : null;
    ui.form = r ? { id: r.id, nom: r.nom, missions: r.missions.slice(), seuil: r.seuil || 0, jours: r.jours.slice(), horaire: !!r.avant, avant: r.avant, alors: r.alors, actif: r.actif } : { id: '', nom: '', missions: [], seuil: 0, jours: [1, 2, 3, 4, 5, 6, 7], horaire: false, avant: '', alors: "+30 min d'écran", actif: true };
    ui.route = 'p-edit-regle'; render();
  },
  saveRule: () => {
    const f = ui.form, nom = (f.nom || '').trim(); if (!nom) return toast('Donne un nom à la règle');
    if (!f.missions.length && !(Number(f.seuil) > 0)) return toast('Choisis des missions ou un nombre de squishies');
    if (!f.jours.length) return toast('Choisis au moins un jour');
    if (!(f.alors || '').trim()) return toast('Choisis la récompense');
    const o = { nom, missions: f.missions.slice(), seuil: Number(f.seuil) || 0, avant: f.horaire ? (f.avant || '18:00') : '', jours: f.jours.slice().sort(), alors: f.alors.trim(), actif: f.actif };
    if (f.id) Object.assign(S.rules.find(r => r.id === f.id), o); else S.rules.push(Object.assign({ id: 'r' + uid() }, o));
    save(); ui.form = null; ui.route = 'p-regles'; render();
  },
  delReq: d => { ui.modal = { type: 'confirm', title: 'Supprimer cette demande ?', text: "Elle disparaît aussi chez l'enfant.", cb: () => { const r = S.requests.find(x => x.id === d.id); if (r) { r.del = 1; r.u = Date.now(); save(); } render(); } }; render(); },
  delRule: () => { const id = ui.form.id; ui.modal = { type: 'confirm', title: 'Supprimer cette règle ?', text: '', cb: () => { S.rules = S.rules.filter(r => r.id !== id); save(); ui.form = null; ui.route = 'p-regles'; render(); } }; render(); },
  fSet: d => { ui.form[d.k] = d.k === 'pts' ? Number(d.v) : d.v; render(); },
  fToggle: d => { ui.form[d.k] = !ui.form[d.k]; render(); },
  fDay: d => { const v = Number(d.v), j = ui.form.jours; ui.form.jours = j.includes(v) ? j.filter(x => x !== v) : j.concat(v); render(); },
  fMission: d => { const m = ui.form.missions; ui.form.missions = m.includes(d.v) ? m.filter(x => x !== d.v) : m.concat(d.v); render(); },
  fAide: d => { const m = ui.form.aide; ui.form.aide = m.includes(d.v) ? m.filter(x => x !== d.v) : m.concat(d.v); render(); },
  dtab: d => { ui.dtab = d.k; render(); },
  reply: d => { const r = S.requests.find(x => x.id === d.id); ui.reqId = d.id; ui.form = { st: r.st === 'pending' ? '' : r.st, raison: r.raison || '', cond: r.cond || '' }; ui.route = 'p-reponse'; render(); },
  sendReply: () => { const f = ui.form; if (!f.st) return toast('Choisis ta réponse'); const r = S.requests.find(x => x.id === ui.reqId); r.st = f.st; r.raison = (f.raison || '').trim(); r.cond = f.st === 'oui' ? '' : (f.cond || '').trim(); r.rd = today(); save(); ui.form = null; ui.route = 'p-demandes'; render(); toast('Réponse envoyée'); },
  delMenu: d => { S.menu.splice(Number(d.i), 1); save(); render(); },
  addMenu: () => { const v = ($('#newmenu').value || '').trim(); if (!v) return; S.menu.push(v); save(); render(); },
  momentStart: d => { ui.form = d.k === 'gentil' ? { type: 'gentil', note: '' } : { type: 'crise', trig: '', aide: [], calme: true }; ui.route = 'p-moments'; render(); },
  saveMoment: () => {
    const f = ui.form, before = S.rewards.length;
    S.moments.push({ d: today(), t: hm(), type: f.type, note: (f.note || '').trim(), trig: f.trig || '', aide: f.aide || [], calme: !!f.calme });
    evalRewards(); save(); ui.form = null; render(); toast(f.type === 'gentil' ? 'Noté : +1 squishy' : 'Noté. Aucun squishy perdu.');
  },
  changePin: () => { ui.pinCb = null; ui.modal = { type: 'pinSet', change: true }; render(); },
  pinOk: async () => {
    const m = ui.modal; if (!m) return; const p1 = ($('#pin1') || {}).value || '';
    if (m.type === 'pin') {
      if (await hash(p1, S.settings.pinSalt) === S.settings.pinHash) { const cb = ui.pinCb; ui.pinCb = null; ui.modal = null; render(); if (cb) cb(); } else { m.err = 'Code incorrect'; render(); }
    } else {
      const p2 = ($('#pin2') || {}).value || '';
      if (!/^\d{4}$/.test(p1)) { m.err = 'Le code doit avoir 4 chiffres'; render(); return; }
      if (p1 !== p2) { m.err = 'Les deux codes sont différents'; render(); return; }
      S.settings.pinSalt = uid() + uid(); S.settings.pinHash = await hash(p1, S.settings.pinSalt); save();
      const cb = ui.pinCb; ui.pinCb = null; ui.modal = null; render(); toast('Code enregistré'); if (cb) cb();
    }
  },
  syncBtn: () => syncNow(false),
  exportData: () => {
    const blob = new Blob([JSON.stringify(exportable(), null, 1)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mon-jardin-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  resetData: () => { ui.modal = { type: 'confirm', title: 'Tout effacer ?', text: 'Missions, règles, historique et code parents seront supprimés de cet appareil.', cb: () => { localStorage.removeItem(KEY); S = DEF(); ui.mode = 'child'; ui.route = 'home'; render(); toast('Appareil remis à zéro'); } }; render(); }
};
function addReq(txt) { S.requests.push({ id: uid(), d: today(), t: hm(), txt, st: 'pending', raison: '', cond: '', rd: '' }); save(); ui.modal = null; render(); toast('Ta demande est envoyée'); }

// ---------- synchronisation Google Sheet (Apps Script) ----------
function exportable() {
  const c = JSON.parse(JSON.stringify(S)); for (const k of ['pinHash', 'pinSalt', 'syncUrl', 'syncKey', 'syncedRev']) delete c.settings[k]; return c;
}
function tables() {
  const yn = b => b ? 'OUI' : 'NON', st = { pending: 'À traiter', oui: 'Oui', non: 'Pas ce soir', plus: 'Plus tard' };
  const weeks = {}; for (const e of S.log) if (e.st === 'done') { const m = mById(e.mid); if (m) { const w = weekStart(e.d); weeks[w] = (weeks[w] || 0) + m.pts; } }
  for (const x of S.moments) { const w = weekStart(x.d); if (x.type === 'gentil' || (x.type === 'crise' && x.calme)) weeks[w] = (weeks[w] || 0) + 1; }
  return {
    'Missions': [['id', 'Mission', 'Groupe', 'Squishies', 'Jours', 'Avant (heure)', 'Sous-tâches', 'Actif']].concat(S.missions.map(m => [m.id, m.titre, '', m.pts, joursLabel(m.jours), m.avant, m.subs.join('|'), yn(m.actif)])),
    'Règles': [['id', 'Règle', 'Missions à faire (ids)', 'Squishies de la semaine (seuil)', 'Avant (heure)', 'Jours', 'Alors', 'Actif']].concat(S.rules.map(r => [r.id, r.nom, r.missions.join(';'), r.seuil || '', r.avant, joursLabel(r.jours), r.alors, yn(r.actif)])),
    'Demandes': [['id', 'Date', 'Demande', 'Statut', 'Réponse', 'Raison', 'Condition pour un oui', 'Date de réponse']].concat(S.requests.map(r => [r.id, r.d, r.txt, st[r.st], r.st === 'pending' ? '' : st[r.st], r.raison, r.cond, r.rd])),
    'Météo': [['Date', 'Heure', 'Météo', 'Mot']].concat(S.weather.map(w => [w.d, w.t, mood(w.k).l, w.mot + (w.parler ? ' [veut en parler]' : '')])),
    'Moments': [['Date', 'Heure', 'Type', 'Déclencheur', 'Ce qui a aidé', 'Retour au calme']].concat(S.moments.map(x => [x.d, x.t, x.type === 'gentil' ? 'Moment gentil' : 'Crise', x.type === 'gentil' ? x.note : x.trig, (x.aide || []).join(', '), x.calme ? 'OUI' : ''])),
    'Squishies': [['Semaine du', 'Squishies gagnés']].concat(Object.keys(weeks).sort().map(w => [w, weeks[w]])),
    'Validations': [['Date', 'Mission (id)', 'Mission', 'Statut', 'Heure', 'Sous-tâches faites']].concat(S.log.filter(e => e.st !== 'todo').map(e => { const m = mById(e.mid); return [e.d, e.mid, m ? m.titre : '?', { done: 'Fait', skip: 'Pas aujourd\'hui', pending: 'En attente' }[e.st], e.at, (e.subs || []).filter(Boolean).length || '']; })),
    'Réglages': [['Clé', 'Valeur'], ['Prénom', S.settings.prenom], ['Version de l\'appli', 1]]
  };
}
async function post(body) {
  const r = await fetch(S.settings.syncUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ key: S.settings.syncKey }, body)) });
  return r.json();
}
let syncing = false;
async function syncNow(silent) {
  const s = S.settings;
  if (!s.syncUrl || !s.syncKey) { if (!silent) toast("Renseigne l'adresse et le mot de passe"); return; }
  if (syncing) return; syncing = true; let msg = '';
  try {
    const info = await post({ action: 'info' }); if (!info.ok) throw new Error(info.error || 'refusé');
    if (info.rev > S.rev) { const r = await post({ action: 'pull' }); if (!r.ok) throw new Error(r.error || 'refusé'); applyRemote(r.data, info.rev); msg = 'Données récupérées du Google Sheet'; }
    else if (S.rev > info.rev) { const r = await post({ action: 'push', rev: S.rev, data: exportable(), tables: tables() }); if (!r.ok) throw new Error(r.error || 'refusé'); msg = 'Données envoyées au Google Sheet'; }
    else msg = 'Déjà à jour';
    S.settings.syncedRev = Date.now(); save(false);
    if (!silent) toast(msg); const el = $('#syncmsg'); if (el) el.textContent = 'Dernière synchronisation : ' + new Date().toLocaleString('fr-FR');
  } catch (e) { if (!silent) toast('Synchronisation impossible : ' + e.message); }
  finally { syncing = false; }
}
function applyRemote(data, rev) {
  const keep = ['pinHash', 'pinSalt', 'syncUrl', 'syncKey', 'syncedRev'], old = S.settings, n = Object.assign(DEF(), data);
  n.settings = Object.assign(DEF().settings, data.settings || {}); keep.forEach(k => n.settings[k] = old[k]); n.rev = rev || data.rev || Date.now();
  S = n; save(false); render();
}

// ---------- démarrage ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (el.dataset.a === 'overlay') { if (e.target === el) A.closeModal(); return; }
  if (el.tagName === 'INPUT') return;
  const f = A[el.dataset.a]; if (f) f(el.dataset, el, e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset && el.dataset.f && ui.form) ui.form[el.dataset.f] = el.type === 'number' ? Number(el.value) : el.value;
  else if (el.dataset && el.dataset.s) { S.settings[el.dataset.s] = el.type === 'number' ? Math.max(1, Number(el.value) || 1) : el.value; save(el.dataset.s === 'prenom' || el.dataset.s === 'goal'); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset && el.dataset.a === 'importData' && el.files && el.files[0]) {
    const rd = new FileReader();
    rd.onload = () => { try { const d = JSON.parse(rd.result); if (!d || !Array.isArray(d.missions)) throw new Error('format'); applyRemote(d, Date.now()); toast('Données importées'); } catch (x) { toast("Ce fichier n'est pas valide"); } };
    rd.readAsText(el.files[0]);
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && (e.target.id === 'pin1' || e.target.id === 'pin2')) A.pinOk(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) ui.hiddenAt = Date.now();
  else { if (ui.mode === 'parent' && ui.hiddenAt && Date.now() - ui.hiddenAt > 120000) { ui.mode = 'child'; ui.route = 'home'; ui.form = null; render(); } if (S.settings.syncUrl) syncNow(true); }
});

S = load(); evalRewards(); render();
if (S.settings.syncUrl) setTimeout(() => syncNow(true), 1200);
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
