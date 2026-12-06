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

  // ---- tirer vers le bas pour recharger ----
  let y0 = null, dy = 0, busy = false, el = null;
  const top = () => (window.scrollY || 0) <= 0 && !Array.from(document.querySelectorAll('.main,#app,main')).some(e => e.scrollTop > 0) && !ui.modal;
  const bubble = () => { if (!el) { el = document.createElement('div'); el.style.cssText = 'position:fixed;top:0;left:50%;transform:translate(-50%,-60px);z-index:200;background:#fff;border:2px solid #E9E0FF;border-radius:999px;padding:8px 16px;font:700 15px Nunito,system-ui,sans-serif;color:#3A1B6E;box-shadow:0 4px 14px rgba(58,27,110,.25);transition:transform .2s;pointer-events:none'; document.body.appendChild(el); } return el; };
  document.addEventListener('touchstart', e => { if (busy || e.touches.length !== 1 || !top()) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (y0 === null || busy) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 12 && top()) { const b = bubble(); b.textContent = dy > 90 ? '↻ Relâche pour actualiser' : '↓ Tire pour actualiser'; b.style.transform = 'translate(-50%,' + Math.min(dy * .6, 70) + 'px)'; }
  }, { passive: true });
  document.addEventListener('touchend', async () => {
    if (y0 === null) return;
    const go = dy > 90; y0 = null;
    if (!go) { if (el) el.style.transform = 'translate(-50%,-60px)'; return; }
    busy = true; const b = bubble(); b.textContent = '↻ Actualisation…'; b.style.transform = 'translate(-50%,24px)';
    try { if (typeof syncNow === 'function') await Promise.race([syncNow(true), new Promise(r => setTimeout(r, 6000))]); } catch (e) { }
    location.reload();
  }, { passive: true });
})();
