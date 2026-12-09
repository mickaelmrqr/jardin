// Notifications en grand (parents et enfant), qui restent tant qu'on n'a pas répondu
(function () {
  'use strict';
  const HANDLING = ['p-reponse', 'p-valider', 'p-moments', 'p-recompenses'];
  const ackKey = 'jardin.kidack';
  const acked = () => { try { return JSON.parse(localStorage.getItem(ackKey) || '[]'); } catch (e) { return []; } };
  const ack = k => { const a = acked(); if (!a.includes(k)) { a.push(k); try { localStorage.setItem(ackKey, JSON.stringify(a.slice(-200))); } catch (e) { /* ignoré */ } } };
  const disKey = 'jardin.n8dis';
  const dismissed = () => { try { return JSON.parse(localStorage.getItem(disKey) || '[]'); } catch (e) { return []; } };
  const dismiss = k => { const a = dismissed(); if (!a.includes(k)) { a.push(k); try { localStorage.setItem(disKey, JSON.stringify(a.slice(-200))); } catch (e) { /* ignoré */ } } };
  const behOf = d => { const l = (S.moments || []).filter(x => x.d === d); return l.length ? l[l.length - 1] : null; };
  const rk = r => r.id + '|' + r.st + '|' + (r.rd || '') + '|' + (r.bonus || 0);

  function css() {
    if (document.getElementById('n8-css')) return;
    const s = document.createElement('style'); s.id = 'n8-css';
    s.textContent = '#n8{position:fixed;inset:0;z-index:900;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(58,27,110,.55);animation:n8in .3s ease-out}' +
      '#n8 .c{width:min(92vw,560px);background:#fff;border-radius:32px;padding:30px 26px;text-align:center;box-shadow:0 14px 50px rgba(58,27,110,.4);color:#3A1B6E;display:flex;flex-direction:column;align-items:center;gap:12px}' +
      '#n8 .e{font-size:64px;line-height:1;animation:n8b 1.2s ease-in-out infinite}' +
      '#n8 h1{font:600 clamp(26px,5vw,38px) Fredoka,system-ui,sans-serif;margin:0}' +
      '#n8 p{font:700 clamp(17px,3vw,22px) Nunito,system-ui,sans-serif;margin:0;color:#6B4A9E}' +
      '#n8 .big{font:600 clamp(24px,5vw,34px) Fredoka,system-ui,sans-serif;margin:0;color:#3A1B6E}' +
      '#n8 button{margin-top:8px;min-height:64px;width:100%;border:0;border-radius:32px;background:#7E55E8;color:#fff;font:700 22px Nunito,system-ui,sans-serif}' +
      '#n8 button.n8x{margin-top:0;min-height:48px;background:#EFE8FF;color:#5B3BB0;font-size:17px}' +
      '#n8 .more{font-size:14px;margin:0;opacity:.7}' +
      '@keyframes n8in{from{opacity:0}}@keyframes n8b{50%{transform:scale(1.15) rotate(6deg)}}' +
      '@media (prefers-reduced-motion:reduce){#n8 .e{animation:none}}';
    document.head.appendChild(s);
  }

  function parentItem() {
    const sk = dismissed(), ok = id => !sk.includes(id);
    /* météo : on ne prévient que si elle veut en parler à un adulte */
    let sn = []; try { sn = JSON.parse(localStorage.getItem('jardin.seen.' + (ui.cid || ui.dataCid || '')) || '[]'); } catch (e) { /* ignoré */ }
    const wk = w => 'w|' + w.d + '|' + w.t + '|' + w.k, lim = addDays(today(), -3);
    const w = S.weather.slice().reverse().find(x => x.parler && x.d >= lim && !sn.includes(wk(x) + '|P') && ok('w' + wk(x)));
    if (w) return { id: 'w' + wk(w), e: '☁️', t: (S.settings.prenom || 'Elle') + ' veut en parler à un adulte', s: dateLabel(w.d) + ' à ' + w.t + (w.mot ? ' · ' + w.mot : ''), b: 'Voir', go: () => A.notif({ kind: 'w', k: wk(w) + '|P', wk: wk(w) }) };
    const q = S.requests.find(r => r.st === 'pending' && !r.del && ok('q' + r.id));
    if (q) return { id: 'q' + q.id, e: '💬', t: 'Nouvelle demande de ' + (S.settings.prenom || 'ton enfant'), s: q.txt, b: 'Répondre', go: () => A.reply({ id: q.id }) };
    const pend = S.log.filter(e => e.st === 'pending');
    if (pend.length && ok('v')) return { id: 'v', e: '✅', t: pend.length + ' mission' + (pend.length > 1 ? 's' : '') + ' à valider', s: 'Pour que les squishies soient gagnés', b: 'Valider', go: () => { ui.route = 'p-valider'; render(); } };
    if (hm() >= '18:00' && !behOf(today()) && ok('b')) return { id: 'b', e: '💗', t: 'Comportement du jour', s: 'À valider avant « Avant de dormir »', b: 'Choisir le comportement', go: () => { ui.route = 'p-moments'; render(); } };
    const rw = S.rewards.find(r => r.req && !r.used && ok('r' + r.id));
    if (rw) return { id: 'r' + rw.id, e: '🎁', t: 'Récompense demandée', s: rw.txt, b: 'Voir', go: () => { ui.route = 'p-recompenses'; render(); } };
    return null;
  }
  function childItem() {
    const lim = addDays(today(), -1);
    const a = acked();
    const r = S.requests.slice().reverse().find(x => !x.del && x.st && x.st !== 'pending' && (x.rd || '') >= lim && !a.includes(rk(x)));
    if (!r) return null;
    const head = r.st === 'oui' ? ['🎉', 'C\'est oui !'] : r.st === 'non' ? ['💜', 'Pas ce soir'] : ['⏳', 'Plus tard'];
    let s = r.raison ? r.raison : '';
    if (r.st === 'oui' && r.bonus) s += (s ? ' · ' : '') + '+' + r.bonus + ' min d\'écran en plus';
    if (r.cond) s += (s ? ' · ' : '') + 'Pour un oui : ' + r.cond;
    return { id: rk(r), e: head[0], t: 'Réponse à ta demande', big: head[1], q: r.txt, s, b: 'J\'ai lu', go: () => ack(rk(r)) };
  }

  function paint() {
    let it = null;
    const blocked = document.getElementById('dodofx') || document.getElementById('xalert') || ui.modal || ui.preview;
    if (!blocked) {
      if (ui.mode === 'parent' && !HANDLING.includes(ui.route)) it = parentItem();
      else if (ui.mode === 'child') it = childItem();
      if (it && ui.mode === 'child' && dismissed().includes(it.id)) it = null;
    }
    let el = document.getElementById('n8');
    if (!it) { if (el) el.remove(); window.__n8 = null; return; }
    if (el && el.dataset.k === it.id) return;
    css(); if (el) el.remove();
    el = document.createElement('div'); el.id = 'n8'; el.dataset.k = it.id; el.setAttribute('role', 'alertdialog');
    const more = ui.mode === 'parent' ? '' : '';
    el.innerHTML = '<div class="c"><div class="e">' + it.e + '</div><h1>' + esc(it.t) + '</h1>' + (it.q ? '<p>« ' + esc(it.q) + ' »</p>' : '') + (it.big ? '<p class="big">' + esc(it.big) + '</p>' : '') + (it.s ? '<p>' + esc(it.s) + '</p>' : '') + '<button>' + esc(it.b) + '</button><button class="n8x">Fermer, je réponds plus tard</button>' + more + '</div>';
    el.querySelector('button').addEventListener('click', () => { el.remove(); it.go(); render(); });
    el.querySelector('.n8x').addEventListener('click', () => { dismiss(it.id); el.remove(); toast('Gardée dans tes notifications'); render(); });
    document.body.appendChild(el);
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { /* ignoré */ }
  }

  const _render = window.render;
  window.render = function () { _render.apply(this, arguments); try { paint(); } catch (e) { /* ignoré */ } };
  setInterval(() => { try { paint(); } catch (e) { /* ignoré */ } }, 3000);
  try { paint(); } catch (e) { /* ignoré */ }
})();
