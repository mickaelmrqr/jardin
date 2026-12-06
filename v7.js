// Correction du temps d'écran (parent) + tirer vers le bas pour recharger
(function () {
  'use strict';

  const ADJ = [-15, -10, -5, 5, 10, 15];
  const _pr = window.pReglages;
  window.pReglages = function () {
    let h = _pr();
    const t = today();
    const net = (S.screens || []).filter(x => x.d === t && x.adj).reduce((a, x) => a + x.adj, 0);
    const sec = `<h2 class="lab" style="margin-top:18px">Corriger le temps d'écran d'aujourd'hui</h2>
    <p class="small" style="margin-bottom:8px">Un oubli d'arrêt ou une erreur ? Ajoute ou retire des minutes. Ajusté aujourd'hui : <b>${net > 0 ? '+' : ''}${net} min</b>.</p>
    <div class="wrap">${ADJ.map(m => `<button class="chip" data-a="scrAdj" data-m="${m}" style="min-height:48px">${m > 0 ? '+' : '−'}${Math.abs(m)} min</button>`).join('')}</div>
    ${net ? '<button class="btn soft block" style="margin-top:10px" data-a="scrAdjReset">Annuler mes corrections du jour</button>' : ''}`;
    return h.replace('<div class="col" style="margin-top:14px"><button class="btn soft block" data-a="exportData">', sec + '<div class="col" style="margin-top:14px"><button class="btn soft block" data-a="exportData">');
  };
  Object.assign(A, {
    scrAdj: d => { const n = Date.now(); if (!S.screens) S.screens = []; S.screens.push({ id: uid(), d: today(), scr: 'Correction', start: n, end: n, adj: Number(d.m), u: n }); save(); toast((Number(d.m) > 0 ? 'Temps d\'écran : +' : 'Temps d\'écran : −') + Math.abs(d.m) + ' min'); render(); },
    scrAdjReset: () => { const t = today(), n = Date.now(); (S.screens || []).filter(x => x.d === t && x.adj).slice().forEach(x => { S.screens.push({ id: uid(), d: t, scr: 'Correction', start: n, end: n, adj: -x.adj, u: n }); }); save(); toast('Corrections annulées'); render(); }
  });

  // ---- pas de zoom (téléphone et tablette) ----
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

  // ---- accueil enfant sur tablette : un peu plus petit + ascenseur visible ----
  try {
    const sc = document.createElement('style');
    sc.textContent = '@media (min-width:700px){' +
      'body[data-mode=child] .main[data-r=home] .home{zoom:.9;height:calc(100%/.9)!important}' +
      'body[data-mode=child] .main[data-r=home] .home>.col{overflow-y:scroll!important;padding-right:10px!important;scrollbar-width:auto;scrollbar-color:#9A78F5 #EEE7F7}' +
      'body[data-mode=child] .main[data-r=home] .home>.col::-webkit-scrollbar{width:12px}' +
      'body[data-mode=child] .main[data-r=home] .home>.col::-webkit-scrollbar-track{background:#EEE7F7;border-radius:8px}' +
      'body[data-mode=child] .main[data-r=home] .home>.col::-webkit-scrollbar-thumb{background:#9A78F5;border-radius:8px;border:2px solid #EEE7F7}}' +
      '@media (min-width:700px) and (max-height:800px){body[data-mode=child] .main[data-r=home] .home{zoom:.82;height:calc(100%/.82)!important}}';
    document.head.appendChild(sc);
    const s0 = document.createElement('style'); s0.textContent = '.tabonly{display:none}'; document.head.appendChild(s0);
    const s2 = document.createElement('style');
    const C = 'body[data-mode=child] ';
    s2.textContent = '@media (min-width:700px){' +
      C + '.main[data-r=home] .home{grid-template-columns:1fr 1fr!important;grid-template-rows:auto minmax(0,1fr)!important}' +
      C + '.main[data-r=home] .home>.head{grid-column:1!important;grid-row:1!important}' +
      C + '.main[data-r=home] .home>.head .subt{display:none!important}' +
      C + '.main[data-r=home] .home>.col:nth-child(2){grid-column:1!important;grid-row:2!important}' +
      C + '.main[data-r=home] .home>.col:nth-child(3){grid-column:2!important;grid-row:1/3!important}' +
      C + '.main[data-r=home] .home .card.soft svg{height:min(34vh,310px)!important}' +
      C + '.tabonly{display:flex!important;gap:10px}' + C + '.phoneonly{display:none!important}' +
      C + '.main[data-r=demandes]>*,' + C + '.main[data-r=meteo]>*{zoom:.8}' +
      C + '.main[data-r=meteo] .mood{min-height:96px!important;padding:6px!important;gap:2px!important}' +
      C + '.main[data-r=meteo] .mood svg{width:36px!important;height:36px!important}' +
      C + '#xbar{width:min(470px,54vw)!important}' +
      C + '.nav{padding-right:min(490px,56vw)!important;min-height:84px}' +
      C + '#xbar .xhd{min-height:68px!important;font-size:20px!important;gap:12px!important}' +
      C + '#xbar .xhd b{font-size:32px!important}' +
      C + '#xbar #xic svg{width:38px!important;height:38px!important}' +
      C + '#xbar .xg button{min-height:72px!important;font-size:15px!important}' +
      C + '#xbar .xgo{min-height:60px!important;font-size:20px!important}}';
    document.head.appendChild(s2);
  } catch (e) { /* ignoré */ }

  // ---- tirer vers le bas pour recharger ----
  let y0 = null, dy = 0, busy = false, el = null, tgt = null;
  try { const st = document.createElement('style'); st.textContent = 'html,body{overscroll-behavior-y:contain;touch-action:manipulation}'; document.head.appendChild(st); } catch (e) { /* ignoré */ }
  const top = t => { if ((window.scrollY || 0) > 0 || (document.scrollingElement && document.scrollingElement.scrollTop > 0) || ui.modal) return false; for (let e = t instanceof Element ? t : null; e && e !== document.documentElement; e = e.parentElement) { if (e.scrollTop > 0) return false; } return true; };
  const bubble = () => { if (!el) { el = document.createElement('div'); el.style.cssText = 'position:fixed;top:0;left:50%;transform:translate(-50%,-60px);z-index:200;background:#fff;border:2px solid #E9E0FF;border-radius:999px;padding:8px 16px;font:700 15px Nunito,system-ui,sans-serif;color:#3A1B6E;box-shadow:0 4px 14px rgba(58,27,110,.25);transition:transform .2s;pointer-events:none'; document.body.appendChild(el); } return el; };
  document.addEventListener('touchstart', e => { if (busy || e.touches.length !== 1 || !top(e.target)) { y0 = null; return; } tgt = e.target; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (y0 === null || busy) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 12 && top(tgt)) { const b = bubble(); b.textContent = dy > 80 ? '↻ Relâche pour actualiser' : '↓ Tire pour actualiser'; b.style.transform = 'translate(-50%,' + Math.min(dy * .6, 70) + 'px)'; }
  }, { passive: true });
  document.addEventListener('touchend', async () => {
    if (y0 === null) return;
    const go = dy > 80; y0 = null;
    if (!go) { if (el) el.style.transform = 'translate(-50%,-60px)'; return; }
    busy = true; const b = bubble(); b.textContent = '↻ Actualisation…'; b.style.transform = 'translate(-50%,24px)';
    try { if (typeof syncNow === 'function') await Promise.race([syncNow(true), new Promise(r => setTimeout(r, 6000))]); } catch (e) { }
    location.reload();
  }, { passive: true });
})();
