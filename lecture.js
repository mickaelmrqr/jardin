/* Compteur de lecture : bandeau « Je lis » (pause / reprise), objectif 30 min par jour, alerte Bravo avec sonnerie de 10 s. */
(function () {
  'use strict';
  var GOAL = 30 * 60000, open = false, bar = null, prev = window.render;
  var ICO = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5c3-1.2 6-1 9 1v13c-3-2-6-2.2-9-1z" fill="#FFE0F0" stroke="#FF6F91" stroke-width="2"/><path d="M21 5.5c-3-1.2-6-1-9 1v13c3-2 6-2.2 9-1z" fill="#E9E0FF" stroke="#7E55E8" stroke-width="2"/></svg>';
  var CH = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6" stroke="#7E55E8" stroke-width="2.6"/></svg>';
  function list() { if (!S.screens) S.screens = []; return S.screens; }
  function active() { return list().find(function (x) { return x.lec && x.end === -1; }); }
  function elapsed() { var t = 'L' + today(), n = Date.now(), u = 0; list().forEach(function (x) { if (x.lec && x.d === t) u += (x.end === -1 ? n : x.end) - x.start; }); return u; }
  function fmt(ms) { var s = Math.floor(Math.max(0, ms) / 1000), m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  var fk = function () { return 'jardin.lec.' + today(); };
  function flag(v) { try { if (v === undefined) return localStorage.getItem(fk()) === '1' || !!window.__lecF; if (v) { localStorage.setItem(fk(), '1'); } } catch (e) { if (v === undefined) return !!window.__lecF; window.__lecF = 1; } }

  function css() {
    if (document.getElementById('l-css')) return;
    var s = document.createElement('style'); s.id = 'l-css';
    s.textContent = '#lbar{position:fixed;z-index:29;padding:0;pointer-events:none}#lbar .lin{pointer-events:auto;width:100%;background:#fff;border-radius:20px;box-shadow:0 4px 18px rgba(58,27,110,.22);border:2px solid #E9E0FF;overflow:hidden;box-sizing:border-box}' +
      '#lbar .lhd{display:flex;align-items:center;gap:10px;width:100%;border:0;background:transparent;padding:6px 14px;min-height:46px;font:700 15px Nunito,system-ui,sans-serif;color:#3A1B6E;text-align:left}' +
      '#lbar .lhd b{font:600 20px Fredoka,system-ui,sans-serif;margin-left:auto;font-variant-numeric:tabular-nums}#lbar .lhd small{font:700 12px Nunito,system-ui,sans-serif;opacity:.65}' +
      '#lbar .ch{display:flex;transition:transform .25s}#lbar.open .ch{transform:rotate(180deg)}#lbar.run{border-color:#FF8FAB}#lbar.done{border-color:#3DBE7A}' +
      '#lbar.run #lic{animation:lpulse 1.6s ease-in-out infinite}@keyframes lpulse{50%{transform:scale(1.15)}}' +
      '#lbar .lpg{height:6px;background:#EFE8FF;margin:0 14px 6px;border-radius:3px;overflow:hidden}#lbar .lpg i{display:block;height:100%;width:0;background:linear-gradient(90deg,#9A78F5,#FF8FAB);transition:width .6s}#lbar.done .lpg i{background:#3DBE7A}' +
      '#lbar .lbd{display:none;padding:2px 12px 12px;gap:8px}#lbar.open .lbd{display:flex}' +
      '#lbar .lbd button{flex:1;min-height:52px;border:0;border-radius:16px;font:700 17px Nunito,system-ui,sans-serif;color:#fff;background:#7E55E8}#lbar .lbd button.pause{background:#FFA23C}#lbar .lbd button.fin{background:#FF6F91}' +
      '#lalert{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:24px;color:#fff;cursor:pointer;background:linear-gradient(160deg,#3DBE7A,#7E55E8);animation:lin .35s ease-out}@keyframes lin{from{opacity:0;transform:scale(.96)}}' +
      '#lalert .big{font-size:clamp(80px,20vw,150px);animation:lbounce 1s ease-in-out infinite}@keyframes lbounce{50%{transform:translateY(-14px) rotate(-6deg)}}' +
      '#lalert h1{font:600 clamp(40px,8vw,72px) Fredoka,system-ui,sans-serif;margin:0}#lalert p{font:700 clamp(20px,3.4vw,32px) Nunito,system-ui,sans-serif;margin:0;max-width:680px}' +
      '#lalert button{margin-top:10px;min-height:64px;padding:0 44px;border:0;border-radius:32px;background:#fff;color:#3A1B6E;font:700 22px Nunito,system-ui,sans-serif}' +
      '@media (prefers-reduced-motion: reduce){#lalert .big,#lbar.run #lic{animation:none}}';
    document.head.appendChild(s);
  }

  var AC = null, ring = null, stopT = null;
  function actx() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) { /* ignoré */ } } return AC; }
  document.addEventListener('pointerdown', actx, { passive: true });
  function beep(f, d, vol) { var c = actx(); if (!c) return; var o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05); }
  function stopRing() { clearInterval(ring); clearTimeout(stopT); ring = stopT = null; }
  function startRing(secs) {
    stopRing();
    var step = function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { setTimeout(function () { beep(f, .28, .3); }, i * 220); }); if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]); };
    step(); ring = setInterval(step, 1800); stopT = setTimeout(stopRing, secs * 1000);
  }
  function closeAlert() { var el = document.getElementById('lalert'); if (el) el.remove(); stopRing(); }
  function showAlert() {
    closeAlert();
    var el = document.createElement('div'); el.id = 'lalert'; el.setAttribute('role', 'alertdialog');
    el.innerHTML = '<div class="big">📚</div><h1>Bravo !</h1><p>Tu as lu tes 30 minutes pour aujourd\'hui !</p><button>Merci !</button>';
    el.addEventListener('click', closeAlert); document.body.appendChild(el);
    startRing(10);
  }

  function ensure() {
    if (bar) return bar;
    css();
    bar = document.createElement('div'); bar.id = 'lbar';
    bar.innerHTML = '<div class="lin"><button class="lhd" id="lhd" aria-expanded="false"><span id="lic">' + ICO + '</span><span id="ltx"></span><b id="lt"></b><span class="ch">' + CH + '</span></button><div class="lpg"><i id="lpg"></i></div><div class="lbd" id="lbd"></div></div>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.id === 'lhd') { open = !open; if (open) { var xb = document.getElementById('xbar'); if (xb && xb.classList.contains('open')) { var h = xb.querySelector('#xhd'); if (h) h.click(); } } paint(true); return; }
      var a = active(), n = Date.now();
      if (t.dataset.l === 'go') { list().push({ id: uid(), d: 'L' + today(), scr: 'Lecture', lec: 1, start: n, end: -1, u: n }); open = false; }
      else if (a) { a.end = n; a.u = n; open = false; }
      save(); paint(true);
    });
    return bar;
  }
  function place() {
    var xb = document.getElementById('xbar'); if (!xb || xb.style.display === 'none') return;
    var r = xb.querySelector('.xin').getBoundingClientRect(), hid = xb.classList.contains('open');
    bar.style.visibility = hid ? 'hidden' : '';
    bar.style.left = r.left + 'px'; bar.style.width = r.width + 'px'; bar.style.bottom = (window.innerHeight - r.top + 8) + 'px';
  }
  function paint(full) {
    if (!bar) return;
    var a = active(), e = elapsed(), done = e >= GOAL;
    bar.className = (open ? 'open ' : '') + (a ? 'run ' : '') + (done ? 'done' : '');
    bar.querySelector('#lt').innerHTML = fmt(e) + ' <small>/ 30 min</small>';
    bar.querySelector('#ltx').textContent = done ? 'Bravo ! ✓' : a ? 'Je lis…' : e > 0 ? 'Lecture en pause' : 'Lecture';
    bar.querySelector('#lpg').style.width = Math.min(100, e / GOAL * 100) + '%';
    if (full) {
      bar.querySelector('#lhd').setAttribute('aria-expanded', open);
      bar.querySelector('#lbd').innerHTML = a ? '<button class="pause" data-l="pause">⏸ Pause</button><button class="fin" data-l="stop">✔ J\'ai fini</button>' : '<button data-l="go">' + (e > 0 ? '▶ Reprendre' : '📖 Je lis') + '</button>';
    }
    if (a && done && !flag()) { flag(true); if (ui.mode === 'child' && !ui.preview) showAlert(); }
    place();
  }
  window.render = function () {
    prev.apply(this, arguments);
    var xb = document.getElementById('xbar'), v = (ui.mode === 'child' || ui.mode === 'parent') && xb && xb.style.display !== 'none' && typeof S !== 'undefined' && S && S.settings;
    if (!v) { if (bar) bar.style.display = 'none'; return; }
    ensure().style.display = ''; paint(true);
  };
  setInterval(function () { if (bar && bar.style.display !== 'none') paint(false); }, 1000);
  window.addEventListener('resize', function () { if (bar) place(); });
  if (document.querySelector('#app .nav')) window.render();
})();
