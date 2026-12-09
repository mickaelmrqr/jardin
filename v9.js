// Temps d'écran en direct sur la page parent : affichage + modification
(function () {
  'use strict';
  const fmt = ms => { ms = Math.max(0, ms); const neg = ms < 0, s = Math.floor(Math.abs(ms) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60, p = n => (n < 10 ? '0' : '') + n; return (neg ? '+' : '') + (h ? h + ':' + p(m) : m) + ':' + p(r); };
  const STEPS = [-15, -10, -5, 5, 10, 15];
  const lecMs = () => { const d = 'L' + today(), n = Date.now(); return (S.screens || []).reduce((u, e) => u + (e.lec && e.d === d ? (e.end === -1 ? n : e.end) - e.start : 0), 0); };
  const lecTxt = () => { const ms = lecMs(), m = Math.floor(ms / 60000), s = Math.floor(ms % 60000 / 1000); return m + ':' + (s < 10 ? '0' : '') + s + ' / 30 min' + (ms >= 1800000 ? ' ✓' : ''); };
  const lecRun = () => (S.screens || []).some(e => e.lec && e.end === -1);
  function card() {
    const x = window.xRem ? window.xRem() : null; if (!x) return '';
    const a = x.a;
    return `<div class="card" id="pt-card" style="margin-bottom:12px;text-align:center"><p class="lab" style="margin:0 0 4px">Temps d'écran de ${esc(S.settings.prenom || 'ton enfant')} (en direct)</p>
    <div id="pt-t" style="font:600 44px Fredoka,system-ui,sans-serif;color:${x.r <= 0 ? 'var(--pink)' : 'var(--ink,#3A1B6E)'}">${fmt(x.r)}</div>
    <p class="small" id="pt-s" style="margin:0 0 10px">${a ? 'En cours : ' + esc(a.scr) : 'Aucun écran en cours'} · restant aujourd'hui</p>
    <div class="wrap" style="justify-content:center">${STEPS.map(m => `<button class="chip" data-a="scrAdj" data-m="${m}" style="min-height:48px">${m > 0 ? '+' : '−'}${Math.abs(m)} min</button>`).join('')}</div>
    ${a ? '<button class="btn soft block" style="margin-top:10px" data-a="scrStop">Arrêter l\'écran en cours</button>' : ''}
    <div style="margin-top:12px;padding-top:10px;border-top:2px solid #EFE8FF"><p class="lab" style="margin:0 0 2px">Temps de lecture aujourd'hui</p><div id="pt-lec" style="font:600 28px Fredoka,system-ui,sans-serif">${lecTxt()}</div><p class="small" id="pt-lecs" style="margin:0">${lecRun() ? 'Lecture en cours…' : 'Pas de lecture en cours'}</p></div></div>`;
  }
  const _screen = window.screen;
  window.screen = function () {
    let h = _screen();
    if (ui.mode === 'parent' && ui.route === 'p-menu') {
      const k = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">';
      const i = h.indexOf(k); if (i > -1) h = h.slice(0, i) + card() + h.slice(i);
    }
    return h;
  };
  const _pd = window.pDemandes;
  window.pDemandes = function () {
    let h = _pd();
    if (ui.dtab === 'menu') return h;
    S.requests.filter(r => !r.del && r.st && r.st !== 'pending').forEach(r => {
      const btn = '<button class="btn soft sm" data-a="reply" data-id="' + r.id + '" style="align-self:flex-start">Modifier la réponse</button>';
      const info = r.st === 'oui' ? '<p class="small" style="color:var(--pink);font-weight:700">' + (r.bonus ? '+' + r.bonus + ' min d\'écran en plus' : 'Pas de temps d\'écran en plus') + '</p>' : '';
      h = h.replace(btn, info + '<button class="btn soft sm" data-a="reply" data-id="' + r.id + '" style="align-self:flex-start">Modifier (réponse, temps d\'écran)</button>');
    });
    return h;
  };
  A.scrStop = () => { const a = window.xRem && window.xRem().a; if (!a) return; const n = Date.now(); a.end = n; a.u = n; save(); toast('Écran arrêté'); render(); };
  setInterval(() => {
    const lt = document.getElementById('pt-lec'); if (lt) { lt.textContent = lecTxt(); const ls = document.getElementById('pt-lecs'); if (ls) ls.textContent = lecRun() ? 'Lecture en cours…' : 'Pas de lecture en cours'; }
  }, 1000);
  document.addEventListener('input', e => {
    const el = e.target; if (!el || !el.dataset || el.dataset.j === undefined) return;
    const j = (S.settings.ecranJ || []).slice(0, 7); while (j.length < 7) j.push(null);
    j[+el.dataset.j] = el.value === '' ? null : Math.max(0, Math.min(600, Number(el.value) || 0));
    S.settings.ecranJ = j.every(v => v === null) ? null : j; save(true);
  });
  setInterval(() => {
    const t = document.getElementById('pt-t'); if (!t || !window.xRem) return;
    const x = window.xRem(); t.textContent = fmt(x.r); t.style.color = x.r <= 0 ? 'var(--pink)' : 'var(--ink,#3A1B6E)';
  }, 1000);
})();
