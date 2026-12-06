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
  /* date au-dessus de l'arbre (tablette) */
  var prev = window.render;
  window.render = function () {
    prev.apply(this, arguments);
    try {
      var h = document.querySelector('body[data-mode=child] .main[data-r=home] .home');
      if (!h || h.querySelector('.ldate')) return;
      var d = h.querySelector('.head .subt'), tree = h.querySelector('.col:nth-child(2)>:nth-child(2)');
      if (d && tree) { var p = document.createElement('p'); p.className = 'ldate'; p.textContent = d.textContent; tree.insertBefore(p, tree.firstChild); }
    } catch (e) { /* ignoré */ }
  };
  if (document.querySelector('#app .nav')) window.render();
})();
