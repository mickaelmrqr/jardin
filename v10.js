// Météo : plus de notification, sauf si elle veut en parler à un adulte ; temps d'écran prévu par jour
(function () {
  'use strict';
  const seenKey = () => 'jardin.seen.' + (ui.cid || ui.dataCid || '');
  function quiet() {
    try {
      const lim = addDays(today(), -3), sn = JSON.parse(localStorage.getItem(seenKey()) || '[]'); let ch = false;
      (S.weather || []).forEach(w => { if (w.parler || w.d < lim) return; const k = 'w|' + w.d + '|' + w.t + '|' + w.k; if (!sn.includes(k)) { sn.push(k); ch = true; } });
      if (ch) localStorage.setItem(seenKey(), JSON.stringify(sn.slice(-300)));
    } catch (e) { /* ignoré */ }
  }
  const _render = window.render;
  window.render = function () { quiet(); return _render.apply(this, arguments); };

  /* le bonus d'une réponse compte le jour où il a été accordé, même si on modifie la réponse plus tard */
  const _send = A.sendReply;
  A.sendReply = function () {
    const id = ui.reqId, r0 = S.requests.find(x => x.id === id), ob = r0 ? (r0.bonus || 0) : 0, obd = r0 ? (r0.bd || r0.rd || '') : '';
    const res = _send.apply(this, arguments);
    const r = S.requests.find(x => x.id === id);
    if (r && r.st && r.st !== 'pending') { r.bd = r.bonus ? (ob === r.bonus && obd ? obd : today()) : ''; save(); }
    return res;
  };

  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const _pr = window.pReglages;
  window.pReglages = function () {
    let h = _pr().replace('Temps d\'écran par jour (minutes)', 'Temps d\'écran par défaut (minutes)');
    const d = S.settings.ecran || 60, j = S.settings.ecranJ || [];
    const sec = '<h2 class="lab" style="margin-top:18px">Temps d\'écran prévu chaque jour</h2><p class="small" style="margin-bottom:8px">Chaque jour, le temps d\'écran revient à cette valeur (les bonus de la veille ne comptent plus). Laisse vide pour utiliser le temps par défaut.</p>' +
      '<div style="display:grid;grid-template-columns:1fr 100px;gap:6px 10px;align-items:center">' + DAYS.map((n, i) => '<label for="s-ej' + i + '">' + n + '</label><input id="s-ej' + i + '" type="number" min="0" max="600" data-j="' + i + '" placeholder="' + d + '" value="' + (j[i] === null || j[i] === undefined ? '' : j[i]) + '">').join('') + '</div>';
    const m = '<div class="col" style="margin-top:14px"><button class="btn soft block" data-a="exportData">';
    return h.indexOf(m) > -1 ? h.replace(m, sec + m) : h + sec;
  };
  const _ex = window.exportable;
  window.exportable = function () { const c = _ex(); c.settings.ecranJ = S.settings.ecranJ || null; return c; };

  /* ordinateur (souris, écran large) : on démarre sur la vue adulte, pas sur la vue enfant */
  try {
    const pc = window.matchMedia && matchMedia('(pointer:fine) and (hover:hover)').matches && window.innerWidth >= 900;
    if (pc && AUTH.adult && ui.mode === 'child' && !ui.preview) { ui.mode = 'adult'; ui.au = { step: 'pw' }; ui.form = null; ui.route = 'home'; render(); }
  } catch (e) { /* ignoré */ }

  /* souris : un visuel de survol sur tous les boutons et zones cliquables */
  try {
    const s = document.createElement('style'); s.id = 'v10-hover';
    const sel = 'button:not(:disabled),[data-a],.chip,.card[data-a],.nav button,select,label[for],summary,a[href]';
    s.textContent = '@media (hover:hover) and (pointer:fine){' +
      sel.split(',').map(x => x + ':hover').join(',') + '{cursor:pointer;filter:brightness(.94) saturate(1.1);box-shadow:0 0 0 3px rgba(126,85,232,.35),0 4px 12px rgba(58,27,110,.18)!important;transform:translateY(-1px)}' +
      sel.split(',').map(x => x + ':active').join(',') + '{transform:translateY(0) scale(.98);filter:brightness(.88)}' +
      sel.split(',').map(x => x + ':focus-visible').join(',') + '{outline:3px solid #7E55E8;outline-offset:2px}' +
      'button,[data-a],.chip{transition:filter .15s,box-shadow .15s,transform .15s}}' +
      '@media (prefers-reduced-motion:reduce){button,[data-a],.chip{transition:none!important;transform:none!important}}';
    document.head.appendChild(s);
  } catch (e) { /* ignoré */ }
})();
