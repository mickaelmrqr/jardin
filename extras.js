/* Bandeau temps d'écran : démarrer / arrêter un écran, temps restant. */
(function () {
  'use strict';
  var SCR = [['tv', 'TV', '📺'], ['mama', 'Tél. Maman', '📱'], ['papa', 'Tél. Papa', '📱'], ['tab', 'Tablette', '🧒'], ['sw', 'Switch', '🎮']];
  var open = false, bar = null, tick = null;
  var prevRender = window.render;
  var min = function (ms) { return Math.max(0, Math.round(ms / 60000)); };
  function list() { if (!S.screens) S.screens = []; return S.screens; }
  function active() { return list().find(function (x) { return !x.end; }); }
  function lab(id) { var s = SCR.find(function (x) { return x[0] === id; }); return s ? s : ['', id, '📺']; }
  function bonus() {
    var t = today(), b = 0;
    (S.rewards || []).forEach(function (r) { if (r.used && (r.ud === t) ) { var m = /(\d+)\s*min/.exec(r.txt || ''); if (m) b += +m[1]; } });
    return b;
  }
  function remaining() {
    var t = today(), used = 0, now = Date.now();
    list().forEach(function (x) { if (x.d === t) used += (x.end || now) - x.start; });
    return ((S.settings.ecran || 60) + bonus()) * 60000 - used;
  }
  function fmt(ms) {
    var neg = ms < 0, s = Math.floor(Math.abs(ms) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return (neg ? '+' : '') + (h ? h + ':' + p(m) : m) + ':' + p(r);
  }
  function css() {
    if (document.getElementById('x-css')) return;
    var s = document.createElement('style'); s.id = 'x-css';
    s.textContent = '#xbar{position:fixed;left:0;right:0;bottom:calc(76px + env(safe-area-inset-bottom));z-index:30;display:flex;justify-content:center;padding:0 10px;pointer-events:none}' +
      '#xbar .xin{pointer-events:auto;width:100%;max-width:520px;background:#fff;border-radius:22px;box-shadow:0 4px 18px rgba(58,27,110,.22);border:2px solid #E9E0FF;overflow:hidden}' +
      '#xbar .xhd{display:flex;align-items:center;gap:10px;width:100%;border:0;background:transparent;padding:8px 14px;min-height:48px;font:700 16px Nunito,system-ui,sans-serif;color:#3A1B6E;text-align:left}' +
      '#xbar .xhd b{font:600 22px Fredoka,system-ui,sans-serif;margin-left:auto;font-variant-numeric:tabular-nums}' +
      '#xbar .xhd .ch{transition:transform .25s}#xbar.open .xhd .ch{transform:rotate(180deg)}' +
      '#xbar.run{border-color:#9A78F5}#xbar.low{border-color:#FFC93C}#xbar.zero{border-color:#FF6F91;background:#FFF0F5}' +
      '#xbar .xbd{max-height:0;transition:max-height .3s ease;padding:0 12px}#xbar.open .xbd{max-height:260px;padding:0 12px 12px}' +
      '#xbar .xg{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}' +
      '#xbar .xg button{flex:1 1 30%;min-height:52px;border:2px solid #E9E0FF;background:#F7F3FF;border-radius:16px;font:700 14px Nunito,system-ui,sans-serif;color:#3A1B6E}' +
      '#xbar .xg button[aria-pressed=true]{background:#7E55E8;color:#fff;border-color:#7E55E8}' +
      '#xbar .xgo{width:100%;min-height:52px;border:0;border-radius:18px;font:700 18px Nunito,system-ui,sans-serif;color:#fff;background:#7E55E8}' +
      '#xbar .xgo.stop{background:#FF6F91}#xbar .xgo[disabled]{opacity:.45}' +
      '.main{padding-bottom:150px!important}' +
      '@media (min-width:900px) and (orientation:landscape){#xbar{bottom:0;left:104px;padding:0}#xbar .xin{max-width:none;border-radius:0;border-width:2px 0 0;box-shadow:0 -2px 12px rgba(58,27,110,.1)}' +
      '#xbar .xhd,#xbar .xbd{max-width:1080px;margin:0 auto}#xbar .xbd{width:100%;box-sizing:border-box}.main{padding-bottom:110px!important}}';
    document.head.appendChild(s);
  }
  var pick = null;
  function ensure() {
    if (bar) return bar;
    css();
    bar = document.createElement('div'); bar.id = 'xbar';
    bar.innerHTML = '<div class="xin"><button class="xhd" id="xhd" aria-expanded="false"><span id="xic">⏱️</span><span id="xtx"></span><b id="xt"></b><span class="ch">⌃</span></button><div class="xbd"><div class="xg" id="xg"></div><button class="xgo" id="xgo"></button></div></div>';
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
    var cls = a ? (r <= 0 ? 'zero' : r < 5 * 60000 ? 'low' : 'run') : '';
    bar.firstChild.className = 'xin'; bar.className = (open ? 'open ' : '') + cls;
    bar.querySelector('#xt').textContent = fmt(r);
    bar.querySelector('#xtx').textContent = a ? a.scr + ' en cours' : 'Temps d’écran restant';
    bar.querySelector('#xic').textContent = a ? '▶️' : '⏱️';
    if (full) {
      bar.querySelector('#xhd').setAttribute('aria-expanded', open);
      var g = bar.querySelector('#xg'), go = bar.querySelector('#xgo');
      g.style.display = a ? 'none' : '';
      g.innerHTML = SCR.map(function (s) { return '<button data-x="' + s[0] + '" aria-pressed="' + (pick === s[0]) + '">' + s[2] + ' ' + s[1] + '</button>'; }).join('');
      go.className = 'xgo' + (a ? ' stop' : '');
      go.textContent = a ? 'Arrêter ' + a.scr : 'Démarrer';
      go.disabled = !a && !pick;
    }
    if (a && r <= 0 && !bar._warned) { bar._warned = 1; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); if (typeof toast === 'function') toast('Le temps d’écran est terminé !'); }
    if (!a || r > 0) bar._warned = 0;
  }
  function visible() { var app = document.getElementById('app'); return !!(app && app.querySelector('.nav')) && typeof S !== 'undefined' && S && S.settings; }
  window.render = function () {
    prevRender.apply(this, arguments);
    var v = visible();
    if (!v) { if (bar) bar.style.display = 'none'; return; }
    ensure().style.display = '';
    paint(true);
  };
  if (document.querySelector('#app .nav')) window.render();
  if (!tick) tick = setInterval(function () { if (bar && bar.style.display !== 'none') paint(false); }, 1000);
})();
