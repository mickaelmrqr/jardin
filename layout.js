/* Accueil enfant : 3 colonnes sur tablette (gauche : météo/comportement/boutons, milieu : arbre, droite : missions), défilement des missions partout. */
(function () {
  'use strict';
  try {
    var C = 'body[data-mode=child] .main[data-r=home] .home';
    var s = document.createElement('style');
    s.textContent =
      /* téléphone : le contenu défile et ne passe plus sous les bandeaux du bas */
      'body[data-mode=child] .main[data-r=home]{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain;padding-bottom:190px!important}' +
      '@media (min-width:700px){' +
      'body[data-mode=child] .main[data-r=home]{padding-bottom:14px!important;overflow:hidden}' +
      C + '{grid-template-columns:minmax(230px,1fr) minmax(0,1.15fr) minmax(230px,1fr)!important;grid-template-rows:auto auto auto auto minmax(0,1fr)!important;gap:8px 14px!important}' +
      C + '>.head{grid-column:1!important;grid-row:1!important}' +
      C + '>.col:nth-child(2){display:contents!important}' +
      C + '>.col:nth-child(2)>:nth-child(1){grid-column:1;grid-row:2}' +
      C + '>.col:nth-child(2)>:nth-child(2){grid-column:2;grid-row:1/-1;align-self:stretch;justify-content:center;min-height:0;overflow:hidden}' +
      C + '>.col:nth-child(2)>:nth-child(3){grid-column:1;grid-row:3}' +
      C + '>.col:nth-child(2)>:nth-child(4){grid-column:1;grid-row:4;flex-direction:column}' +
      C + '>.col:nth-child(2)>:nth-child(5){grid-column:1;grid-row:5;align-self:start}' +
      C + '>.col:nth-child(2)>.tabonly .btn{width:100%;min-height:54px}' +
      C + '>.col:nth-child(3){grid-column:3!important;grid-row:1/-1!important;overflow-y:scroll!important;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain;padding:2px 22px 160px 2px!important;margin-right:-22px!important;min-height:0}' +
      C + ' .card.soft svg{height:min(34vh,320px)!important;max-width:100%}}';
    document.head.appendChild(s);
  } catch (e) { /* ignoré */ }
})();
