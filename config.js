/* Configuration publique (aucun secret ici) + animation d'ouverture. */
window.JARDIN = { API: 'https://script.google.com/macros/s/AKfycbzCqBOdDYG8cgKgQH5hV0CNyb0XNeTfWqUiv_Cb1DHNve5s-IMs1Uk_IX5zfuWtUjxiVA/exec', CLIENT_ID: '47099225282-64m90eko387khk45d59jj7vi2n5kegkn.apps.googleusercontent.com' };
(function () {
  var app = document.getElementById('app');
  if (app) app.style.visibility = 'hidden';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var st = document.createElement('style');
  st.textContent = '#splash{position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:linear-gradient(160deg,#FFD6EC,#E9E0FF 55%,#C8B6FF);transition:opacity .45s;overflow:hidden}' +
    '#splash.out{opacity:0;pointer-events:none}' +
    '#splash svg{width:min(62vw,260px);height:auto;overflow:visible}' +
    '#splash .grow{transform-box:fill-box;transform-origin:50% 100%;animation:sg .75s cubic-bezier(.2,1.4,.4,1) both}' +
    '#splash .pop{transform-box:fill-box;transform-origin:center;animation:sp .5s cubic-bezier(.3,1.7,.5,1) both;animation-delay:calc(.75s + var(--i)*.15s)}' +
    '#splash h1{margin:6px 0 0;font:600 40px Fredoka,system-ui,sans-serif;color:#3A1B6E;animation:sf .6s 2.2s both}' +
    '#splash p{margin:0;font:700 17px Nunito,system-ui,sans-serif;color:#6B4A9E;animation:sf .6s 2.7s both}' +
    '#splash i{position:absolute;width:10px;height:10px;border-radius:50%;background:#fff;opacity:0;animation:sk 1.6s ease-in-out infinite}' +
    '@keyframes sg{from{transform:scale(0)}to{transform:scale(1)}}' +
    '@keyframes sp{from{transform:scale(0) rotate(-25deg);opacity:0}to{transform:none;opacity:1}}' +
    '@keyframes sf{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
    '@keyframes sk{0%,100%{opacity:0;transform:scale(.3)}50%{opacity:.9;transform:scale(1)}}';
  document.head.appendChild(st);
  var K = '#3A1B6E', cols = ['#FF8FAB', '#FFFFFF', '#FFC93C', '#9FF0D2', '#C8B6FF', '#8FD3FF'], pos = [[62, 24], [38, 42], [86, 42], [62, 52], [32, 66], [92, 66]], b = '';
  pos.forEach(function (p, i) {
    b += '<g class="pop" style="--i:' + i + '"><g transform="translate(' + p[0] + ' ' + p[1] + ')"><ellipse rx="9.5" ry="8.5" fill="' + cols[i] + '" stroke="' + K + '" stroke-width="1.4"/><circle cx="-3.4" cy="-1" r="1.4" fill="' + K + '"/><circle cx="3.4" cy="-1" r="1.4" fill="' + K + '"/><circle cx="-6" cy="2.5" r="1.9" fill="#FF6F91" fill-opacity=".55"/><circle cx="6" cy="2.5" r="1.9" fill="#FF6F91" fill-opacity=".55"/><path d="M-1.6 3q1.6 1.7 3.2 0" fill="none" stroke="' + K + '" stroke-width="1.1" stroke-linecap="round"/></g></g>';
  });
  var spark = '';
  [[12, 18], [80, 12], [22, 70], [88, 62], [50, 8], [66, 82], [8, 44], [92, 34]].forEach(function (p, i) { spark += '<i style="left:' + p[0] + '%;top:' + p[1] + '%;animation-delay:' + (i * 0.23).toFixed(2) + 's"></i>'; });
  var d = document.createElement('div'); d.id = 'splash'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = spark + '<svg viewBox="0 0 124 124"><g class="grow"><rect x="54" y="66" width="16" height="50" rx="6" fill="#8A5A3B"/><circle cx="62" cy="46" r="36" fill="#7E55E8"/><circle cx="38" cy="58" r="22" fill="#9A78F5"/><circle cx="88" cy="58" r="22" fill="#9A78F5"/><rect x="10" y="112" width="104" height="6" rx="3" fill="#B9A0FF"/></g>' + b + '</svg><h1>Mon jardin</h1><p>Prête à faire pousser des squishies ?</p>';
  document.body.appendChild(d);
  var gone = false;
  function bye() { if (gone) return; gone = true; d.className = 'out'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 520); }
  d.addEventListener('click', bye);
  setTimeout(bye, 5500);
})();
