/* Temps d'écran : bandeau dans la barre du bas, jolies icônes, alertes (5 min et 0 min) avec sonneries. Remplace extras.js. */
(function () {
  'use strict';
  var SCR = [['tv', 'TV', 'tv'], ['mama', 'Tél. Maman', 'phone'], ['papa', 'Tél. Papa', 'phone'], ['tab', 'Tablette', 'tablet'], ['sw', 'Switch', 'pad']];
  var open = false, bar = null, tick = null, pick = null;
  var prevRender = window.render;
  var min = function (ms) { return Math.max(0, Math.round(ms / 60000)); };

  // ---------- icônes ----------
  var SV = function (size, body) { return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>'; };
  var ICONS = {
    clock: '<circle cx="12" cy="13" r="8" fill="#F1E9FF" stroke="#7E55E8" stroke-width="2"/><path d="M12 9v4.2l2.6 1.6" stroke="#FF6F91" stroke-width="2"/><path d="M9.5 3h5M18.5 5l1.5 1.5" stroke="#7E55E8" stroke-width="2"/>',
    play: '<defs><linearGradient id="xg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9A78F5"/><stop offset="1" stop-color="#FF8FAB"/></linearGradient></defs><circle cx="12" cy="12" r="10" fill="url(#xg1)"/><path d="M10 8.2l6 3.8-6 3.8z" fill="#fff" stroke="#fff" stroke-width="1.2"/>',
    tv: '<rect x="3" y="7" width="18" height="12" rx="3.5" fill="#E9E0FF" stroke="#7E55E8" stroke-width="2"/><path d="M9 3.5L12 7l3-3.5" stroke="#FF6F91" stroke-width="2"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="3" fill="#FFE0F0" stroke="#FF6F91" stroke-width="2"/><circle cx="12" cy="18" r="1" fill="#FF6F91" stroke="none"/>',
    tablet: '<rect x="3.5" y="4" width="17" height="16" rx="3" fill="#E9E0FF" stroke="#7E55E8" stroke-width="2"/><circle cx="18" cy="12" r=".9" fill="#7E55E8" stroke="none"/>',
    pad: '<rect x="2.5" y="6.5" width="7" height="11" rx="3.2" fill="#8FD3FF" stroke="#3A1B6E" stroke-width="1.6"/><rect x="14.5" y="6.5" width="7" height="11" rx="3.2" fill="#FF8FAB" stroke="#3A1B6E" stroke-width="1.6"/><rect x="9.5" y="8" width="5" height="8" rx="1" fill="#fff" stroke="#3A1B6E" stroke-width="1.4"/>',
    chev: '<path d="M6 15l6-6 6 6" stroke="#7E55E8" stroke-width="2.6"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" stroke="#fff" stroke-width="1.8"/><path d="M9 19c.6-1.6 2-2 3-2s2.4.4 3 2z" fill="#fff" stroke="none"/>',
    stop: '<circle cx="12" cy="12" r="9.5" stroke="#fff" stroke-width="2"/><path d="M8 12h8" stroke="#fff" stroke-width="2.6"/>'
  };
  var ic = function (n, s) { return SV(s || 24, ICONS[n]); };

  function list() { if (!S.screens) S.screens = []; return S.screens; }
  function active() { return list().find(function (x) { return !x.end; }); }
  function lab(id) { var s = SCR.find(function (x) { return x[0] === id; }); return s || ['', id, 'tv']; }
  function icoFor(name) { var s = SCR.find(function (x) { return x[1] === name; }); return s ? s[2] : 'tv'; }
  function bonus() {
    var t = today(), b = 0;
    (S.rewards || []).forEach(function (r) { if (r.used && r.ud === t) { var m = /(\d+)\s*min/.exec(r.txt || ''); if (m) b += +m[1]; } });
    (S.requests || []).forEach(function (r) { if (r.st === 'oui' && (r.bd || r.rd) === t && r.bonus) b += +r.bonus || 0; });
    return b;
  }
  function remaining() {
    var t = today(), used = 0, now = Date.now();
    list().forEach(function (x) { if (x.d === t) used += x.adj ? -x.adj * 60000 : (x.end || now) - x.start; });
    return (planned(t) + bonus()) * 60000 - used;
  }
  /* temps prévu pour le jour : réglage du jour de la semaine, sinon temps par défaut */
  function planned(t) {
    var pe = (S.screens || []).find(function (x) { return x.id === 'plan-ecran'; }), j = (pe && pe.plan) || S.settings.ecranJ, v = j && j[dowOf(t) - 1];
    return (v === null || v === undefined || v === '' || isNaN(+v)) ? (S.settings.ecran || 60) : +v;
  }
  window.xRem = function () { return { r: remaining(), a: active() || null }; };
  function fmt(ms) {
    ms = Math.max(0, ms);
    var neg = ms < 0, s = Math.floor(Math.abs(ms) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return (neg ? '+' : '') + (h ? h + ':' + p(m) : m) + ':' + p(r);
  }

  // ---------- styles ----------
  function css() {
    if (document.getElementById('x-css')) return;
    var s = document.createElement('style'); s.id = 'x-css';
    s.textContent = '#xbar{position:fixed;left:0;right:0;bottom:calc(76px + env(safe-area-inset-bottom));z-index:30;display:flex;justify-content:center;padding:0 10px;pointer-events:none}' +
      '#xbar .xin{pointer-events:auto;width:100%;max-width:520px;background:#fff;border-radius:22px;box-shadow:0 4px 18px rgba(58,27,110,.22);border:2px solid #E9E0FF;overflow:hidden}' +
      '#xbar .xhd{display:flex;align-items:center;gap:10px;width:100%;border:0;background:transparent;padding:8px 14px;min-height:48px;font:700 16px Nunito,system-ui,sans-serif;color:#3A1B6E;text-align:left}' +
      '#xbar .xhd b{font:600 22px Fredoka,system-ui,sans-serif;margin-left:auto;font-variant-numeric:tabular-nums}' +
      '#xbar .xhd .ch{display:flex;transition:transform .25s}#xbar.open .xhd .ch{transform:rotate(180deg)}' +
      '#xbar .xhd #xic{display:flex}' +
      '#xbar.run{border-color:#9A78F5}#xbar.low{border-color:#FFC93C}#xbar.zero{border-color:#FF6F91;background:#FFF0F5}' +
      '#xbar.run #xic{animation:xpulse 1.6s ease-in-out infinite}@keyframes xpulse{50%{transform:scale(1.15)}}' +
      '#xbar .xbd{max-height:0;transition:max-height .3s ease;padding:0 12px}#xbar.open .xbd{max-height:300px;padding:0 12px 12px}' +
      '#xbar .xg{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}' +
      '#xbar .xg button{flex:1 1 30%;min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:2px solid #E9E0FF;background:#F7F3FF;border-radius:16px;font:700 13px Nunito,system-ui,sans-serif;color:#3A1B6E}' +
      '#xbar .xg button[aria-pressed=true]{background:#7E55E8;color:#fff;border-color:#7E55E8}' +
      '#xbar .xgo{width:100%;min-height:52px;border:0;border-radius:18px;font:700 18px Nunito,system-ui,sans-serif;color:#fff;background:#7E55E8}' +
      '#xbar .xgo.stop{background:#FF6F91}#xbar .xgo[disabled]{opacity:.45}' +
      '.main{padding-bottom:150px!important}' +
      '@media (min-width:900px) and (orientation:landscape){#xbar{bottom:0;left:104px;padding:0}#xbar .xin{max-width:none;border-radius:0;border-width:2px 0 0;box-shadow:0 -2px 12px rgba(58,27,110,.1)}' +
      '#xbar .xhd,#xbar .xbd{max-width:1080px;margin:0 auto}#xbar .xbd{width:100%;box-sizing:border-box}.main{padding-bottom:110px!important}}' +
      /* tablette, côté enfant : menu en bas, temps d'écran à droite, tout sur une page */
      '@media (min-width:700px){' +
      'body[data-mode=child] .shell{flex-direction:column}' +
      'body[data-mode=child] .nav{flex-direction:row;justify-content:flex-start;gap:14px;width:auto;border-radius:26px 26px 0 0;padding:8px 16px max(8px,env(safe-area-inset-bottom));padding-right:min(400px,48vw);box-shadow:0 -2px 12px rgba(58,27,110,.08)}' +
      'body[data-mode=child] .nav button{width:auto;min-width:104px;min-height:60px;font-size:14px;flex-direction:column}' +
      'body[data-mode=child] #xbar{left:auto;right:14px;bottom:calc(8px + env(safe-area-inset-bottom));width:min(380px,46vw);padding:0}' +
      'body[data-mode=child] #xbar .xin{max-width:none;border-radius:20px;border-width:2px;box-shadow:0 2px 10px rgba(58,27,110,.15)}' +
      'body[data-mode=child] #xbar .xhd,body[data-mode=child] #xbar .xbd{max-width:none;margin:0}' +
      'body[data-mode=child] .main{padding-bottom:14px!important;max-width:none}' +
      'body[data-mode=child] .main[data-r=home]{overflow:hidden;padding:12px 22px 10px}' +
      'body[data-mode=child] .main[data-r=home] .home{display:grid;grid-template-columns:minmax(300px,42%) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:6px 20px;height:100%}' +
      'body[data-mode=child] .main[data-r=home] .home>.head{grid-column:1/-1}' +
      'body[data-mode=child] .main[data-r=home] .home>.col{min-height:0;overflow-y:auto;padding:2px;gap:8px}' +
      'body[data-mode=child] .main[data-r=home] .home .card.soft svg{width:auto!important;height:min(30vh,270px)!important}' +
      'body[data-mode=child] .main[data-r=home] .home .card.soft{padding:10px!important;gap:4px!important}' +
      '}' +
      /* alertes */
      '#xalert{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;padding:24px;color:#fff;cursor:pointer;animation:xin .35s ease-out}' +
      '#xalert.five{background:linear-gradient(160deg,#FFA23C,#FF6F91)}#xalert.zero{background:linear-gradient(160deg,#7E55E8,#FF4F7B)}' +
      '#xalert .xbig{width:min(36vw,200px);height:min(36vw,200px);border-radius:50%;background:#fff3;display:flex;align-items:center;justify-content:center;animation:xshake .8s ease-in-out infinite}' +
      '#xalert h1{font:600 clamp(34px,7vw,64px) Fredoka,system-ui,sans-serif;margin:0}#xalert p{font:700 clamp(18px,3vw,28px) Nunito,system-ui,sans-serif;margin:0;max-width:640px}' +
      '#xalert .xok{margin-top:10px;min-height:64px;padding:0 40px;border:0;border-radius:32px;background:#fff;color:#3A1B6E;font:700 22px Nunito,system-ui,sans-serif}' +
      '@keyframes xin{from{opacity:0;transform:scale(.96)}}@keyframes xshake{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg) scale(1.06)}}' +
      '@media (prefers-reduced-motion: reduce){#xalert .xbig,#xbar.run #xic{animation:none}}';
    document.head.appendChild(s);
  }

  // ---------- sons ----------
  var AC = null, ring = null, ringStop = null;
  function actx() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
    if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) { /* ignoré */ } }
    return AC;
  }
  document.addEventListener('pointerdown', actx, { passive: true });
  function beep(f, d, type, vol) {
    var c = actx(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05);
  }
  function stopRing() { clearInterval(ring); clearTimeout(ringStop); ring = ringStop = null; }
  function startRing(kind, secs) {
    stopRing();
    var five = kind === 'five';
    var step = function () {
      if (five) { beep(880, .3, 'sine', .3); setTimeout(function () { beep(1175, .45, 'sine', .3); }, 330); }
      else { beep(620, .2, 'square', .16); setTimeout(function () { beep(830, .2, 'square', .16); }, 240); setTimeout(function () { beep(620, .2, 'square', .16); }, 480); setTimeout(function () { beep(830, .3, 'square', .16); }, 720); }
      if (navigator.vibrate) navigator.vibrate(five ? [250] : [300, 150, 300]);
    };
    step(); ring = setInterval(step, five ? 1600 : 1500); ringStop = setTimeout(stopRing, secs * 1000);
  }

  // ---------- alertes ----------
  var mem = {};
  var fk = function (k) { return 'jardin.xw.' + today() + '.' + k; };
  function flag(k, v) {
    try { if (v === undefined) return mem[fk(k)] || localStorage.getItem(fk(k)) === '1'; if (v) { mem[fk(k)] = 1; localStorage.setItem(fk(k), '1'); } else { delete mem[fk(k)]; localStorage.removeItem(fk(k)); } }
    catch (e) { if (v === undefined) return !!mem[fk(k)]; if (v) mem[fk(k)] = 1; else delete mem[fk(k)]; }
  }
  function closeAlert() { var el = document.getElementById('xalert'); if (el) el.remove(); stopRing(); }
  function showAlert(kind, r) {
    closeAlert();
    var el = document.createElement('div'); el.id = 'xalert'; el.className = kind; el.setAttribute('role', 'alertdialog');
    var five = kind === 'five', m = Math.max(1, Math.ceil(r / 60000));
    el.innerHTML = '<div class="xbig">' + SV(110, ICONS[five ? 'hourglass' : 'stop']) + '</div><h1>' + (five ? (m >= 5 ? 'Plus que 5 minutes !' : 'Plus que ' + m + ' minute' + (m > 1 ? 's' : '') + ' !') : 'C\'est l\'heure d\'arrêter !') + '</h1><p>' + (five ? 'Finis ce que tu es en train de faire tranquillement.' : 'Ton temps d\'écran est terminé. Éteins l\'écran, merci !') + '</p><button class="xok">' + (five ? 'J\'ai compris' : 'OK, j\'arrête') + '</button>';
    el.addEventListener('click', closeAlert);
    document.body.appendChild(el);
    startRing(kind, five ? 10 : 30);
  }
  function alerts(a, r) {
    if (!(ui.mode === 'child' && !ui.preview)) return;
    if (!a || r > 300000) flag('5', false);
    if (!a || r > 0) flag('0', false);
    if (a && r > 0 && r <= 300000 && !flag('5')) { flag('5', true); showAlert('five', r); }
    if (a && r <= 0 && !flag('0')) { flag('0', true); showAlert('zero', r); }
  }

  // ---------- bandeau ----------
  function ensure() {
    if (bar) return bar;
    css();
    bar = document.createElement('div'); bar.id = 'xbar';
    bar.innerHTML = '<div class="xin"><button class="xhd" id="xhd" aria-expanded="false"><span id="xic"></span><span id="xtx"></span><b id="xt"></b><span class="ch">' + ic('chev', 22) + '</span></button><div class="xbd"><div class="xg" id="xg"></div><button class="xgo" id="xgo"></button></div></div>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.id === 'xhd') { open = !open; paint(true); }
      else if (t.dataset.x) { pick = t.dataset.x; paint(true); }
      else if (t.id === 'xgo') go();
    });
    return bar;
  }
  function go() {
    var a = active(), now = Date.now();
    if (a) { a.end = now; a.u = now; open = false; }
    else {
      if (!pick) return;
      var s = lab(pick);
      list().push({ id: uid(), d: today(), scr: s[1], start: now, end: null, u: now });
      open = false;
    }
    save(); paint(true);
  }
  function paint(full) {
    if (!bar) return;
    var a = active(), r = remaining();
    var cls = r <= 0 ? 'zero' : a ? (r < 5 * 60000 ? 'low' : 'run') : '';
    bar.firstChild.className = 'xin'; bar.className = (open ? 'open ' : '') + cls;
    bar.querySelector('#xt').textContent = fmt(r);
    bar.querySelector('#xtx').textContent = a ? a.scr : 'Temps d’écran';
    var ico = a ? 'play' : 'clock', icEl = bar.querySelector('#xic');
    if (icEl.dataset.i !== (a ? 'p:' + icoFor(a.scr) : 'c')) { icEl.dataset.i = a ? 'p:' + icoFor(a.scr) : 'c'; icEl.innerHTML = a ? ic(icoFor(a.scr), 26) : ic(ico, 26); }
    if (full) {
      bar.querySelector('#xhd').setAttribute('aria-expanded', open);
      var g = bar.querySelector('#xg'), gob = bar.querySelector('#xgo');
      g.style.display = a ? 'none' : '';
      g.innerHTML = SCR.map(function (s) { return '<button data-x="' + s[0] + '" aria-pressed="' + (pick === s[0]) + '">' + ic(s[2], 26) + s[1] + '</button>'; }).join('');
      gob.className = 'xgo' + (a ? ' stop' : '');
      gob.textContent = a ? 'Arrêter ' + a.scr : 'Démarrer';
      gob.disabled = !a && !pick;
    }
    alerts(a, r);
    if (a && r <= 0) { var n = Date.now(); a.end = n + r; a.u = n; save(); paint(true); }
  }
  function visible() { var app = document.getElementById('app'); return !!(app && app.querySelector('.nav')) && typeof S !== 'undefined' && S && S.settings; }
  window.render = function () {
    prevRender.apply(this, arguments);
    try { document.body.dataset.mode = ui.mode || ''; } catch (e) { /* ignoré */ }
    var v = visible();
    if (!v) { if (bar) bar.style.display = 'none'; return; }
    ensure().style.display = '';
    paint(true);
  };
  if (document.querySelector('#app .nav')) window.render();
  if (!tick) tick = setInterval(function () { if (bar && bar.style.display !== 'none') paint(false); }, 1000);
})();
