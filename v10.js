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

  /* temps prévu par jour : gardé dans une entrée synchronisée (id plan-ecran) pour ne pas être effacé par la synchronisation */
  const getPlan = () => { const e = (S.screens || []).find(x => x.id === 'plan-ecran'); return (e && e.plan) || S.settings.ecranJ || []; };
  A.savePlan = () => {
    const arr = [0, 1, 2, 3, 4, 5, 6].map(i => { const el = document.getElementById('s-ej' + i), s = el ? String(el.value).trim() : ''; return s === '' ? null : Math.max(0, Math.min(600, Number(s) || 0)); });
    if (!S.screens) S.screens = [];
    let e = S.screens.find(x => x.id === 'plan-ecran');
    if (!e) { e = { id: 'plan-ecran', d: 'PLAN', scr: 'Plan', start: 1, end: 1 }; S.screens.push(e); }
    e.plan = arr; S.settings.ecranJ = arr;
    save(true); try { if (window.syncNow) syncNow(true); } catch (x) { /* ignoré */ }
    toast('Temps d\'écran enregistrés'); render();
  };

  /* reset de la journée : tout ce qui concerne aujourd'hui repart de zéro, le temps d'écran revient au temps prévu */
  const purgeGone = () => {
    const g = (S.gone || []).map(x => x.k); if (!g.length) return;
    S.moments = (S.moments || []).filter(x => !g.includes('m|' + x.d + '|' + x.t + '|' + x.type));
    if (S.screens) S.screens = S.screens.filter(x => !g.includes('s|' + x.id));
  };
  A.resetDay = () => {
    ui.modal = {
      type: 'confirm', title: 'Remettre la journée à zéro ?',
      text: 'Missions, comportement, météo, temps d\'écran utilisé et bonus d\'aujourd\'hui seront effacés. Le temps d\'écran reprend le temps prévu. Impossible d\'annuler.',
      cb: () => {
        const t = today(), now = Date.now(); S.gone = S.gone || [];
        const gone = k => S.gone.push({ k, u: now });
        S.log.filter(e => e.d === t && e.st !== 'todo').forEach(e => setEntry(t, e.mid, { st: 'todo', at: '' }));
        S.moments.filter(x => x.d === t).forEach(x => gone('m|' + x.d + '|' + x.t + '|' + x.type));
        S.moments = S.moments.filter(x => x.d !== t);
        S.weather.filter(x => x.d === t).forEach(x => gone('w|' + x.d + '|' + x.t + '|' + x.k));
        S.weather = S.weather.filter(x => x.d !== t);
        const sc = x => x.id !== 'plan-ecran' && (x.d === t || x.d === 'L' + t);
        (S.screens || []).filter(sc).forEach(x => gone('s|' + x.id));
        S.screens = (S.screens || []).filter(x => !sc(x));
        S.requests.forEach(r => { if (r.st === 'oui' && r.bonus && (r.bd || r.rd) === t) { r.bonus = 0; r.bd = ''; } });
        S.rewards.forEach(r => { if (r.used && r.ud === t && /\d+\s*min/.test(r.txt || '')) r.ud = ''; });
        save(true); try { if (window.syncNow) syncNow(true); } catch (x) { /* ignoré */ }
        ui.modal = null; toast('Journée remise à zéro'); render();
      }
    };
    render();
  };

  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const _pr = window.pReglages;
  window.pReglages = function () {
    let h = _pr().replace('Temps d\'écran par jour (minutes)', 'Temps d\'écran par défaut (minutes)');
    const d = S.settings.ecran || 60, j = getPlan();
    const sec = '<h2 class="lab" style="margin-top:18px">Temps d\'écran prévu chaque jour</h2><p class="small" style="margin-bottom:8px">Chaque jour, le temps d\'écran revient à cette valeur (les bonus de la veille ne comptent plus). Laisse vide pour utiliser le temps par défaut.</p>' +
      '<div style="display:grid;grid-template-columns:1fr 100px;gap:6px 10px;align-items:center">' + DAYS.map((n, i) => '<label for="s-ej' + i + '">' + n + '</label><input id="s-ej' + i + '" type="number" min="0" max="600" data-j="' + i + '" placeholder="' + d + '" value="' + (j[i] === null || j[i] === undefined ? '' : j[i]) + '">').join('') + '</div><button class="btn block" style="margin-top:12px" data-a="savePlan">Enregistrer</button>' +
      '<h2 class="lab" style="margin-top:18px">Remettre la journée à zéro</h2><p class="small" style="margin-bottom:8px">Efface les missions, le comportement, la météo, le temps d\'écran utilisé et les bonus d\'aujourd\'hui. Le temps d\'écran revient au temps prévu pour ce jour.</p><button class="btn line block" data-a="resetDay">Reset de la journée</button>';
    const m = '<div class="col" style="margin-top:14px"><button class="btn soft block" data-a="exportData">';
    return h.indexOf(m) > -1 ? h.replace(m, sec + m) : h + sec;
  };
  const _ex = window.exportable;
  window.exportable = function () { purgeGone(); const c = _ex(); c.settings.ecranJ = S.settings.ecranJ || null; return c; };

  /* ordinateur (souris, écran large) : on démarre sur la vue adulte, pas sur la vue enfant */
  try {
    const pc = window.matchMedia && matchMedia('(pointer:fine) and (hover:hover)').matches && window.innerWidth >= 900;
    if (pc && ui.mode === 'child' && !ui.preview) { ui.mode = 'adult'; ui.au = { step: AUTH.adult ? 'pw' : 'google' }; ui.form = null; ui.route = 'home'; render(); }
  } catch (e) { /* ignoré */ }

  /* souris : un visuel de survol sur tous les boutons et zones cliquables */
  try {
    const s = document.createElement('style'); s.id = 'v10-hover';
    const sel = 'button:not(:disabled):not(.lhd):not(.xhd)';
    s.textContent = '@media (hover:hover) and (pointer:fine){' +
      sel.split(',').map(x => x + ':hover').join(',') + '{cursor:pointer;filter:brightness(.93) saturate(1.15);box-shadow:0 0 0 3px rgba(126,85,232,.7),0 6px 16px rgba(58,27,110,.25)!important;transform:translateY(-2px) scale(1.02)}' +
      sel.split(',').map(x => x + ':active').join(',') + '{transform:translateY(0) scale(.98);filter:brightness(.88)}' +
      sel.split(',').map(x => x + ':focus-visible').join(',') + '{outline:3px solid #7E55E8;outline-offset:2px}' +
      'button{transition:filter .15s,box-shadow .15s,transform .15s}}' +
      /* PC (vue adulte) : lecture et temps d\'écran sur la même ligne, petits, en bas à droite */
      '@media (min-width:900px){' +
      'body[data-mode=parent] #xbar{left:auto!important;right:14px!important;bottom:calc(8px + env(safe-area-inset-bottom))!important;width:min(300px,30vw)!important;padding:0!important}' +
      'body[data-mode=parent] #lbar{left:auto!important;right:calc(24px + min(300px,30vw))!important;bottom:calc(8px + env(safe-area-inset-bottom))!important;width:min(300px,30vw)!important;margin:0!important;visibility:visible!important}' +
      'body[data-mode=parent] #lbar .lin,body[data-mode=parent] #xbar .xin{max-width:none!important;border-radius:16px!important;border-width:3px!important;box-sizing:border-box;box-shadow:0 2px 10px rgba(58,27,110,.15)!important}' +
      'body[data-mode=parent] #lbar:not(.open) .lin,body[data-mode=parent] #xbar:not(.open) .xin{height:56px;display:flex;flex-direction:column;justify-content:center}' +
      'body[data-mode=parent] #lbar .lhd,body[data-mode=parent] #xbar .xhd{max-width:none!important;margin:0!important;min-height:36px;padding:2px 12px;gap:8px;font:700 15px Nunito,system-ui,sans-serif}' +
      'body[data-mode=parent] #lbar .lhd b,body[data-mode=parent] #xbar .xhd b{font:600 20px Fredoka,system-ui,sans-serif}' +
      'body[data-mode=parent] #lbar .lhd small{display:none}' +
      'body[data-mode=parent] #lbar:not(.open) .lbd,body[data-mode=parent] #xbar:not(.open) .xbd{display:none!important}' +
      'body[data-mode=parent] #lbar .lin,body[data-mode=parent] #xbar .xin{overflow:hidden}' +
      'body[data-mode=parent] #lbar .lhd,body[data-mode=parent] #xbar .xhd{cursor:pointer}' +
      'body[data-mode=parent] #lbar .lpg{margin:0 12px 3px;height:5px}' +
      'body[data-mode=parent] .main{padding-bottom:84px!important}}' +
      '@media (prefers-reduced-motion:reduce){button{transition:none!important;transform:none!important}}';
    document.head.appendChild(s);
  } catch (e) { /* ignoré */ }
})();
