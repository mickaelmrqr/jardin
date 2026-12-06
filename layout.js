/* Accueil enfant : 3 colonnes sur tablette (gauche : météo/comportement/boutons, milieu : arbre + date, droite : missions qui défilent),
   bloc Lecture à gauche du Temps d'écran dans la barre du bas, fenêtres et notifications centrées. */
(function () {
  'use strict';
  try {
    var C = 'body[data-mode=child] ', H = C + '.main[data-r=home] .home';
    var s = document.createElement('style');
    s.textContent =
      /* fenêtres de confirmation et messages : centrés sur la page */
      '.overlay{align-items:center!important;padding:16px;box-sizing:border-box}.sheet{border-radius:28px!important;max-height:88%!important}' +
      '.toast{bottom:auto!important;top:50%!important;transform:translate(-50%,-50%)!important}' +
      /* ombre identique et non coupée sur les deux bandeaux du bas */
      '#xbar,#lbar{filter:none!important}#xbar .xin,#lbar .lin{box-shadow:none!important;border:3px solid #D9CCFA!important}' +
      '#xbar.run .xin,#lbar.run .lin{border-color:#9A78F5!important}#xbar.low .xin{border-color:#FFC93C!important}#xbar.zero .xin{border-color:#FF6F91!important}#lbar.done .lin{border-color:#3DBE7A!important}' +
      /* vagues animées dans les blocs Lecture / Temps d'écran pendant que le temps défile */
      '#lbar .lin,#xbar .xin{position:relative}#lbar .lin>*,#xbar .xin>*{position:relative;z-index:1}' +
      '#lbar.run .lin::before,#lbar.run .lin::after,#xbar.run .xin::before,#xbar.run .xin::after{content:"";position:absolute;left:0;right:0;bottom:0;height:70%;z-index:0;background-repeat:repeat-x;background-size:180px 100%;pointer-events:none}' +
      '#lbar.run .lin::before{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 180 40%27 preserveAspectRatio=%27none%27%3E%3Cpath d=%27M0 20Q45 0 90 20T180 20V40H0Z%27 fill=%27%23FF8FAB%27 fill-opacity=%27.28%27/%3E%3C/svg%3E");animation:lwave 7s linear infinite}' +
      '#lbar.run .lin::after{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 180 40%27 preserveAspectRatio=%27none%27%3E%3Cpath d=%27M0 22Q45 4 90 22T180 22V40H0Z%27 fill=%27%237E55E8%27 fill-opacity=%27.22%27/%3E%3C/svg%3E");height:55%;animation:lwave 5s linear infinite reverse}' +
      '#xbar.run .xin::before,#xbar.low .xin::before,#xbar.zero .xin::before{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 180 40%27 preserveAspectRatio=%27none%27%3E%3Cpath d=%27M0 20Q45 0 90 20T180 20V40H0Z%27 fill=%27%238FD3FF%27 fill-opacity=%27.4%27/%3E%3C/svg%3E");animation:lwave 7s linear infinite}' +
      '#xbar.run .xin::after{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 180 40%27 preserveAspectRatio=%27none%27%3E%3Cpath d=%27M0 22Q45 4 90 22T180 22V40H0Z%27 fill=%27%237E55E8%27 fill-opacity=%27.22%27/%3E%3C/svg%3E");height:55%;animation:lwave 5s linear infinite reverse}' +
      '@keyframes lwave{to{background-position-x:180px}}' +
      /* scène du petit squichy (tablette) à la place de l'arbre */
      '.lscene{display:none}' +
      '@keyframes lbreath{0%,100%{transform:scale(1,1)}50%{transform:scale(1.04,.95)}}@keyframes lflip{0%{transform:scaleX(1)}45%{transform:scaleX(-1)}100%{transform:scaleX(-1)}}@keyframes ltv{0%{fill:#8FD3FF}25%{fill:#FFC93C}50%{fill:#FF8FAB}75%{fill:#9A78F5}100%{fill:#8FD3FF}}@keyframes lblink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}' +
      '.lscene svg .sq{transform-box:fill-box;transform-origin:50% 100%;animation:lbreath 2.2s ease-in-out infinite}.lscene svg .pg{transform-box:fill-box;transform-origin:0% 50%;animation:lflip 2.6s ease-in-out infinite}.lscene svg .scr{animation:ltv 3s linear infinite}.lscene svg .ey{transform-box:fill-box;transform-origin:50% 50%;animation:lblink 4s infinite}' +
      '@media (prefers-reduced-motion: reduce){#lbar .lin::before,#lbar .lin::after,#xbar .xin::before,#xbar .xin::after,.lscene svg *{animation:none!important}}' +
      '.ldate{display:none}.pmini{display:none}' +
      '@media (min-width:900px){.ptop{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px}.ptop>#pt-card{margin-bottom:0!important}' +
      '.pmini{display:flex;gap:14px;align-items:center}.pmini .pt{flex:0 0 auto;text-align:center}.pmini .pt svg{width:auto;height:150px}.pmini .pt b{display:block;font:600 18px Fredoka,system-ui,sans-serif}' +
      '.pmini ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;min-width:0;flex:1;max-height:200px;overflow-y:auto}' +
      '.pmini li{display:flex;align-items:center;gap:8px;font:700 15px Nunito,system-ui,sans-serif}.pmini li i{flex:0 0 18px;height:18px;border-radius:9px;border:2px solid #C9B8F2;box-sizing:border-box}.pmini li.ok i{background:#3DBE7A;border-color:#3DBE7A}.pmini li.wait i{background:#FFC93C;border-color:#FFC93C}' +
      'body[data-mode=parent] .main div[style*="grid-template-columns:1fr 1fr;gap:10px"]{grid-template-columns:repeat(4,1fr)!important}}' +
      /* téléphone : la page défile et ne passe plus sous les bandeaux du bas */
      C + '.main[data-r=home]{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain;padding-bottom:190px!important}' +
      '@media (min-width:700px){' +
      C + '.main[data-r=home]{padding-bottom:14px!important;overflow:hidden}' +
      H + '{grid-template-columns:minmax(230px,1fr) minmax(0,1.25fr) minmax(230px,1fr)!important;grid-template-rows:auto auto auto auto minmax(0,1fr)!important;gap:8px 14px!important}' +
      H + '>.head{grid-column:1!important;grid-row:1!important}' +
      H + '>.col:nth-child(2){display:contents!important}' +
      H + '>.col:nth-child(2)>:nth-child(1){grid-column:1;grid-row:2}' +
      H + '>.col:nth-child(2)>:nth-child(2){grid-column:2;grid-row:1/-1;align-self:stretch;justify-content:center;min-height:0;overflow:hidden}' +
      H + '>.col:nth-child(2)>:nth-child(3){grid-column:1;grid-row:3}' +
      H + '>.col:nth-child(2)>:nth-child(4){grid-column:1;grid-row:4;flex-direction:column}' +
      H + '>.col:nth-child(2)>:nth-child(5){grid-column:1;grid-row:5;align-self:start}' +
      H + '>.col:nth-child(2)>.tabonly .btn{width:100%;min-height:54px}' +
      H + '>.col:nth-child(3){grid-column:3!important;grid-row:1/-1!important;overflow-y:scroll!important;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain;padding:2px 22px 160px 2px!important;margin-right:-22px!important;height:0!important;min-height:100%!important}' +
      H + '>.col:nth-child(2)>:nth-child(2){background:transparent!important;box-shadow:none!important;border:0!important;padding-bottom:80px!important}' +
      H + ' .card.act>*:not(.lscene){display:none!important}' +
      H + ' .card.act .lscene{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center}' +
      H + ' .lscene svg{width:100%!important;max-height:min(46vh,420px)!important;height:auto!important}' +
      H + ' .lscene .lt{font:600 34px Fredoka,system-ui,sans-serif;color:#3A1B6E;margin:0}' +
      H + ' .lscene .lk{font:700 18px Nunito,system-ui,sans-serif;color:#6B4A9E;margin:0}' +
      H + ' .lscene .lstop{width:min(300px,90%);min-height:60px;border:0;border-radius:30px;background:#FF6F91;color:#fff;font:700 20px Nunito,system-ui,sans-serif}' +
      H + ' .card.soft .bar{background:#E6DAFB!important}' +
      H + ' .card.soft svg{width:100%!important;height:auto!important;max-height:min(60vh,560px)!important}' +
      H + ' .ldate{display:block;margin:0;font:600 22px Fredoka,system-ui,sans-serif;color:#6B4A9E;text-transform:capitalize}}' +
      /* grande tablette / PC : Menu | Lecture | Temps d'écran sur une même ligne en bas */
      '@media (min-width:900px){' +
      C + '#xbar{width:min(400px,39vw)!important}' +
      C + '.nav{padding-right:calc(min(400px,39vw) + min(270px,27vw) + 34px)!important}' +
      C + '.nav button{min-width:92px!important}' +
      C + '#lbar{left:auto!important;right:calc(24px + min(400px,39vw))!important;bottom:calc(8px + env(safe-area-inset-bottom))!important;width:min(270px,27vw)!important;visibility:visible!important}' +
      C + '#lbar .lin,' + C + '#xbar .xin{box-sizing:border-box;min-height:74px;border-radius:20px}' +
      C + '#lbar:not(.open) .lin,' + C + '#xbar:not(.open) .xin{height:74px}' +
      C + '#xbar .xbd{overflow:hidden}' + C + '#lbar .lhd{min-height:56px!important;padding:6px 12px!important;gap:8px!important;font-size:17px!important}' +
      C + '#lbar .lhd b{font-size:26px!important}#lbar .lhd small{display:none}' +
      C + '#lbar #ltx{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
      C + '#lbar .lpg{margin:0 12px 6px}}';
    document.head.appendChild(s);
  } catch (e) { /* ignoré */ }
  /* page d'accueil parent (PC) : mini arbre + missions du jour à côté du temps d'écran */
  var prevScreen = window.screen;
  function mini() {
    var t = today(), ms = missionsFor(t), n = 0, tot = ms.reduce(function (a, m) { return a + m.pts; }, 2);
    ms.forEach(function (m) { var e = entry(t, m.id); if (e && e.st === 'done') n += m.pts; });
    try { var mm = /(\d+) \/ (\d+) squishies/.exec(window.childHome()); if (mm) { n = +mm[1]; tot = +mm[2]; } } catch (e) { /* ignoré */ }
    var li = ms.map(function (m) { var e = entry(t, m.id), c = e && e.st === 'done' ? 'ok' : e && e.st === 'pending' ? 'wait' : ''; return '<li class="' + c + '"><i></i><span>' + esc(m.titre) + '</span></li>'; }).join('');
    return '<div class="card pmini"><div class="pt">' + tree(n, 150) + '<b>' + n + ' / ' + tot + ' squishies</b></div><div style="flex:1;min-width:0"><p class="lab" style="margin:0 0 6px">Missions du jour</p><ul>' + (li || '<li>Aucune mission aujourd\'hui</li>') + '</ul></div></div>';
  }
  window.screen = function () {
    var h = prevScreen.apply(this, arguments);
    try {
      if (ui.mode === 'parent' && ui.route === 'p-menu') {
        var i = h.indexOf('<div class="card" id="pt-card"'), j = h.indexOf('<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">');
        if (i > -1 && j > i) h = h.slice(0, i) + '<div class="ptop">' + h.slice(i, j) + mini() + '</div>' + h.slice(j);
      }
    } catch (e) {  /* ignoré */ }
    return h;
  };
  /* l'appareil se souvient de son affichage : enfant ou parent */
  try {
    var role = function (r) { try { if (r) { if (AUTH.role !== r) { AUTH.role = r; saveAuth(); } } else if (AUTH.role) { delete AUTH.role; saveAuth(); } } catch (e) { /* ignoré */ } };
    var wrap = function (k, f) { var o = A[k]; if (typeof o !== 'function') return; A[k] = function () { var r = o.apply(this, arguments); try { f(r); } catch (e) { /* ignoré */ } return r; }; };
    wrap('goChild', function () { if (AUTH.child) role('child'); });
    wrap('childGo', function (r) { Promise.resolve(r).then(function () { if (AUTH.child) role('child'); }); });
    wrap('goAdult', function () { role('parent'); });
    wrap('adultOut', function () { role(null); });
    wrap('childOut', function () { role(null); });
    if (!AUTH.role) role(AUTH.child ? 'child' : AUTH.adult ? 'parent' : null);
    var toParent = function () { ui.mode = 'adult'; ui.au = { step: 'pw' }; ui.form = null; ui.preview = false; ui.route = 'home'; render(); };
    if (AUTH.role === 'parent' && AUTH.adult && ui.mode === 'child' && !ui.preview) toParent();
    document.addEventListener('visibilitychange', function () {
      var was = ui.mode === 'parent', long = ui.hiddenAt && Date.now() - ui.hiddenAt > 120000;
      if (document.hidden || !(was && long)) return;
      setTimeout(function () { if (AUTH.role === 'parent' && AUTH.adult && !document.hidden && ui.mode !== 'adult') toParent(); }, 0);
    }, true);
  } catch (e) { /* ignoré */ }
  /* scène animée : le squichy lit (pages qui défilent) ou regarde la télé, avec un bouton pour arrêter */
  var SQ = '<g class="sq"><path d="M{x} 190c0-62 28-84 70-84s70 22 70 84c0 34-28 48-70 48s-70-14-70-48z" fill="#FF8FAB"/><path d="M{x2} 132c14-10 30-12 44-6" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="{cl}" cy="178" r="9" fill="#FF5F8A" fill-opacity=".45"/><circle cx="{cr}" cy="178" r="9" fill="#FF5F8A" fill-opacity=".45"/><g class="ey"><circle cx="{el}" cy="164" r="9" fill="#fff"/><circle cx="{el2}" cy="{ey}" r="5" fill="#3A1B6E"/><circle cx="{er}" cy="164" r="9" fill="#fff"/><circle cx="{er2}" cy="{ey}" r="5" fill="#3A1B6E"/></g><path d="M{ml} 186q10 9 20 0" stroke="#3A1B6E" stroke-width="3.5" stroke-linecap="round" fill="none"/></g>';
  function sq(x, look) { var o = { x: x, x2: x + 22, cl: x + 24, cr: x + 116, el: x + 42, er: x + 98, el2: x + 42 + look[0], er2: x + 98 + look[0], ey: 164 + look[1], ml: x + 60 }; return SQ.replace(/\{(\w+)\}/g, function (m, k) { return o[k]; }); }
  var SVG_READ = '<svg viewBox="0 0 300 275" aria-hidden="true">' + sq(80, [0, 5]) + '<path d="M80 222l70-14v38l-70 10z" fill="#E9E0FF" stroke="#7E55E8" stroke-width="4" stroke-linejoin="round"/><path d="M220 222l-70-14v38l70 10z" fill="#fff" stroke="#7E55E8" stroke-width="4" stroke-linejoin="round"/><path class="pg" d="M150 208l62 12v38l-62-12z" fill="#FFE0F0" stroke="#FF6F91" stroke-width="3" stroke-linejoin="round"/><path d="M96 228l40-8M96 238l40-8M164 222l40 8M164 232l40 8" stroke="#B9A3F0" stroke-width="3" stroke-linecap="round"/></svg>';
  var SVG_TV = '<svg viewBox="0 0 300 275" aria-hidden="true"><path d="M185 52l20-30M225 52l-20-30" stroke="#7E55E8" stroke-width="5" stroke-linecap="round"/><rect x="150" y="50" width="140" height="106" rx="16" fill="#E9E0FF" stroke="#7E55E8" stroke-width="5"/><rect class="scr" x="162" y="62" width="116" height="82" rx="10" fill="#8FD3FF"/><path d="M178 144l14-14 12 10 18-24 22 28" stroke="#fff" stroke-opacity=".7" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="190" y="156" width="60" height="10" rx="5" fill="#7E55E8"/>' + sq(8, [12, -2]) + '</svg>';
  var SCENE_Q = 'body[data-mode=child] .main[data-r=home] .home>.col:nth-child(2)>:nth-child(2)';
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  function mmss(ms) { var sec = Math.floor(Math.max(0, ms) / 1000), h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return (h ? h + ':' + pad2(m) : m) + ':' + pad2(sec % 60); }
  function activity() {
    try {
      var x = window.xRem ? window.xRem() : null;
      if (x && x.a) return { k: 'tv', t: x.r };
      var l = (S.screens || []).some(function (e) { return e.lec && e.end === -1; });
      if (l) { var d = 'L' + today(), n = Date.now(), u = 0; S.screens.forEach(function (e) { if (e.lec && e.d === d) u += (e.end === -1 ? n : e.end) - e.start; }); return { k: 'read', t: u }; }
    } catch (e) { /* ignoré */ }
    return null;
  }
  function scene() {
    var card = document.querySelector(SCENE_Q); if (!card) return;
    var a = activity(), cur = card.querySelector('.lscene');
    if (!a) { if (cur) cur.remove(); card.classList.remove('act'); return; }
    if (!cur || cur.dataset.k !== a.k) {
      if (cur) cur.remove();
      cur = document.createElement('div'); cur.className = 'lscene'; cur.dataset.k = a.k;
      cur.innerHTML = (a.k === 'tv' ? SVG_TV : SVG_READ) + '<p class="lk">' + (a.k === 'tv' ? 'Je regarde la télé' : 'Je lis…') + '</p><p class="lt"></p><button class="lstop" data-a="' + (a.k === 'tv' ? 'scrStop' : 'lecStop') + '">' + (a.k === 'tv' ? '⏹ Arrêter la télé' : '⏹ J\'ai fini de lire') + '</button>';
      card.insertBefore(cur, card.firstChild); card.classList.add('act');
    }
    var t = cur.querySelector('.lt'); if (t) t.textContent = a.k === 'tv' ? 'Il reste ' + mmss(a.t) : mmss(a.t) + ' / 30 min';
  }
  A.lecStop = function () { var n = Date.now(); (S.screens || []).forEach(function (e) { if (e.lec && e.end === -1) { e.end = n; e.u = n; } }); save(); render(); };
  setInterval(scene, 1000);
  /* date au-dessus de l'arbre (tablette) */
  var prev = window.render;
  window.render = function () {
    prev.apply(this, arguments);
    try {
      var h = document.querySelector('body[data-mode=child] .main[data-r=home] .home');
      if (!h) return;
      scene();
      if (h.querySelector('.ldate')) return;
      var d = h.querySelector('.head .subt'), tree = h.querySelector('.col:nth-child(2)>:nth-child(2)');
      if (d && tree) { var p = document.createElement('p'); p.className = 'ldate'; p.textContent = d.textContent; tree.insertBefore(p, tree.firstChild); }
    } catch (e) { /* ignoré */ }
  };
  if (document.querySelector('#app .nav')) window.render();
})();
