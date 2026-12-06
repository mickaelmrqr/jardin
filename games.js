// Mini-jeux du soir : proposés après « Avant de dormir » (au hasard, ou choisis par un parent)
(function () {
  'use strict';
  const GAMES = {
    respirer: { n: 'Bulle de respiration', e: '🫧', d: 'Respire doucement avec la bulle.' },
    etoiles: { n: 'Attrape-étoiles', e: '⭐', d: 'Touche les étoiles qui tombent doucement.' },
    memo: { n: 'Mémo squishies', e: '🧸', d: 'Retrouve les paires, sans chrono.' },
    de: { n: 'Dé magique', e: '🎲', d: 'Lance le dé et découvre un défi rigolo.' },
    couleurs: { n: 'Chasse aux couleurs', e: '🎨', d: 'Trouve 3 objets d\'une couleur autour de toi.' },
    colorier: { n: 'Coloriage de l\'arbre', e: '🖍️', d: 'Colorie l\'arbre et ses squishies comme tu veux.' },
    puzzle: { n: 'Puzzle-arbre', e: '🧩', d: 'Remets les 9 morceaux de l\'arbre dans l\'ordre.' }
  };
  const MISSIONS = [
    'Dis à quelqu\'un une chose que tu as aimée aujourd\'hui.',
    'Fais un gros câlin à quelqu\'un de la maison.',
    'Raconte ton moment préféré de la journée.',
    'Dis merci à quelqu\'un pour une petite chose.',
    'Choisis ce que tu aimerais rêver cette nuit.',
    'Prépare un vêtement ou un objet pour demain.',
    'Dis trois choses dont tu es fière aujourd\'hui.',
    'Souffle trois fois très fort, comme un dragon gentil.'
  ];
  const DEFIS = [
    'Fais ta plus belle grimace pendant 5 secondes.',
    'Imite un animal sans parler, et fais deviner.',
    'Dis « bonne nuit » dans une voix rigolote.',
    'Fais 10 petits sauts de grenouille en silence.',
    'Invente un nom drôle pour ton doudou ou ton squishy préféré.',
    'Trouve 3 choses douces autour de toi et touche-les.'
  ];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  let G = { id: null, stage: 'intro', mission: '' }, T = [];
  const clr = () => { T.forEach(t => { clearTimeout(t); clearInterval(t); }); T = []; };
  const later = (f, ms) => { T.push(setTimeout(f, ms)); };
  const every = (f, ms) => { T.push(setInterval(f, ms)); };

  function tonight() {
    const p = (S.jeux || []).find(x => x.d === today());
    if (p && GAMES[p.g]) return { g: p.g, parent: true };
    const k = 'jardin.jeu.' + today(); let g = null;
    try { g = localStorage.getItem(k); } catch (e) { /* ignoré */ }
    if (!GAMES[g]) { g = pick(Object.keys(GAMES)); try { localStorage.setItem(k, g); } catch (e) { /* ignoré */ } }
    return { g, parent: false };
  }

  const CSS = `<style>
.gbox{position:relative;border-radius:26px;overflow:hidden;min-height:380px;background:linear-gradient(#2a1a5e,#6d3df0);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:16px}
.gbub{width:120px;height:120px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff9,#8fd3ff99 60%,#c8b6ff88);box-shadow:0 0 40px #8fd3ff88;animation:gbr 8s ease-in-out infinite}
@keyframes gbr{0%,100%{transform:scale(.7)}50%{transform:scale(2.1)}}
.gst{position:absolute;top:-56px;font-size:46px;background:none;border:0;padding:6px;animation:gfall 7s linear forwards;cursor:pointer}
@keyframes gfall{to{transform:translateY(480px)}}
.gpop{position:absolute;font-size:28px;animation:gup .7s ease-out forwards;pointer-events:none}
@keyframes gup{to{transform:translateY(-50px);opacity:0}}
.gmemo{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;width:min(100%,420px)}
.gcard{aspect-ratio:1;border-radius:18px;border:0;font-size:38px;background:#fff3;color:#fff;cursor:pointer;transition:transform .25s}
.gcard.on{background:#fff;transform:rotateY(0)}
.gcard.ok{background:#9ff0d2}
.gdie{font-size:96px;background:#fff;border-radius:26px;border:0;width:150px;height:150px;cursor:pointer;box-shadow:0 8px 24px #0004}
.groll{animation:gshake .25s linear infinite}
@keyframes gshake{25%{transform:rotate(-12deg)}75%{transform:rotate(12deg)}}
@media (prefers-reduced-motion: reduce){.gbub,.gst,.groll{animation-duration:0s}}
</style>`;

  function view() {
    const g = GAMES[G.id] || GAMES.respirer;
    if (G.stage === 'intro') {
      const t = tonight();
      return CSS + `<div class="gbox"><div style="font-size:72px">${g.e}</div><h1 class="title" style="color:#fff">${esc(g.n)}</h1><p>${esc(g.d)}</p><p class="small" style="color:#fffc">${t.parent && t.g === G.id ? 'Un parent te propose ce jeu ce soir.' : 'Le hasard a choisi ce jeu pour toi.'}</p></div>
      <div class="col" style="margin-top:12px"><button class="btn pink block" data-a="jeuStart" style="min-height:60px;font-size:20px">Jouer</button>${t.parent && t.g === G.id ? '' : '<button class="btn soft block" data-a="jeuOther">Un autre jeu</button>'}<button class="btn line block" data-a="jeuQuit">Plus tard</button></div>`;
    }
    if (G.stage === 'end') {
      return CSS + `<div class="gbox"><div style="font-size:64px">🌟</div><h1 class="title" style="color:#fff">Bravo !</h1><p class="small" style="color:#fffc">Ta petite mission du soir</p><p style="font-family:Fredoka;font-weight:500;font-size:22px;line-height:1.35;max-width:420px">${esc(G.mission)}</p></div>
      <div class="col" style="margin-top:12px"><button class="btn pink block" data-a="jeuQuit" style="min-height:60px;font-size:20px">C'est fait, bonne nuit 🌙</button><button class="btn soft block" data-a="jeuStart">Rejouer</button></div>`;
    }
    const titre = { respirer: 'Inspire… souffle…', etoiles: 'Touche les étoiles !', memo: 'Retrouve les paires', de: 'Touche le dé', couleurs: 'Cherche autour de toi', colorier: 'Touche un morceau, puis une couleur', puzzle: 'Touche deux morceaux pour les échanger' }[G.id];
    return CSS + `<div class="gbox" id="gz" aria-live="polite"><p class="small" style="color:#fffc">${titre}</p></div><button class="btn line block" data-a="jeuQuit" style="margin-top:12px">Arrêter</button>`;
  }

  const finish = ms => { later(() => { G.stage = 'end'; G.mission = pick(MISSIONS); render(); }, ms || 400); };

  const INIT = {
    respirer(z) {
      z.insertAdjacentHTML('beforeend', '<div class="gbub"></div><p id="gtx" style="font-family:Fredoka;font-size:26px">Inspire…</p><p class="small" id="gct" style="color:#fffc">1 / 5</p>');
      let step = 0; const tx = z.querySelector('#gtx'), ct = z.querySelector('#gct');
      every(() => { step++; if (step >= 10) { clr(); finish(200); return; } tx.textContent = step % 2 ? 'Souffle…' : 'Inspire…'; ct.textContent = (Math.floor(step / 2) + 1) + ' / 5'; }, 4000);
    },
    etoiles(z) {
      z.style.justifyContent = 'flex-start';
      z.insertAdjacentHTML('beforeend', '<p id="gct" style="font-family:Fredoka;font-size:24px;position:relative;z-index:2">0 / 10</p>');
      let n = 0;
      const spawn = () => {
        const b = document.createElement('button'); b.className = 'gst'; b.setAttribute('aria-label', 'Étoile'); b.textContent = pick(['⭐', '🌟', '✨']);
        b.style.left = (6 + Math.random() * 82) + '%';
        b.addEventListener('animationend', () => b.remove());
        b.addEventListener('click', () => {
          const r = b.getBoundingClientRect(), zr = z.getBoundingClientRect();
          const p = document.createElement('span'); p.className = 'gpop'; p.textContent = '+1'; p.style.left = (r.left - zr.left) + 'px'; p.style.top = (r.top - zr.top) + 'px'; z.appendChild(p); setTimeout(() => p.remove(), 800);
          b.remove(); n++; z.querySelector('#gct').textContent = n + ' / 10';
          if (n >= 10) { clr(); finish(500); }
        });
        z.appendChild(b);
      };
      spawn(); every(spawn, 900); later(() => { clr(); finish(0); }, 90000);
    },
    memo(z) {
      const em = ['🧸', '🐙', '🦄', '🐱', '🍓', '🌈'], cards = shuffle(em.concat(em));
      z.insertAdjacentHTML('beforeend', '<div class="gmemo">' + cards.map((e, i) => `<button class="gcard" data-i="${i}" aria-label="Carte">?</button>`).join('') + '</div>');
      let open = [], done = 0, lock = false;
      z.querySelectorAll('.gcard').forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.i; if (lock || open.includes(i) || b.classList.contains('ok')) return;
        b.textContent = cards[i]; b.classList.add('on'); open.push(i);
        if (open.length === 2) {
          const [a, c] = open; lock = true;
          if (cards[a] === cards[c]) { [a, c].forEach(k => { const x = z.querySelector(`[data-i="${k}"]`); x.classList.remove('on'); x.classList.add('ok'); }); done++; open = []; lock = false; if (done === 6) finish(900); }
          else later(() => { [a, c].forEach(k => { const x = z.querySelector(`[data-i="${k}"]`); x.classList.remove('on'); x.textContent = '?'; }); open = []; lock = false; }, 900);
        }
      }));
    },
    de(z) {
      z.insertAdjacentHTML('beforeend', '<button class="gdie" id="gd" aria-label="Lancer le dé">🎲</button><p id="gdf" style="font-family:Fredoka;font-size:22px;line-height:1.35;max-width:420px;min-height:60px"></p><button class="btn pink" id="gok" style="display:none">Défi relevé !</button>');
      const d = z.querySelector('#gd'), f = z.querySelector('#gdf'), ok = z.querySelector('#gok'); let rolling = false;
      ok.addEventListener('click', () => finish(100));
      d.addEventListener('click', () => {
        if (rolling) return; rolling = true; ok.style.display = 'none'; f.textContent = ''; d.classList.add('groll');
        let k = 0; const iv = setInterval(() => { d.textContent = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][k++ % 6]; }, 120); T.push(iv);
        later(() => { clearInterval(iv); d.classList.remove('groll'); d.textContent = '🎲'; f.textContent = pick(DEFIS); ok.style.display = ''; rolling = false; }, 1400);
      });
    }
  };

  INIT.couleurs = function (z) {
    const C = [['bleu', '#3b82f6'], ['rouge', '#ef4444'], ['vert', '#22c55e'], ['jaune', '#facc15'], ['rose', '#ff8fab'], ['violet', '#8b5cf6'], ['orange', '#fb923c']], c = pick(C);
    z.insertAdjacentHTML('beforeend', `<div style="width:120px;height:120px;border-radius:50%;background:${c[1]};box-shadow:0 0 30px ${c[1]}"></div><p style="font-family:Fredoka;font-size:24px;max-width:380px">Trouve 3 choses <b>${c[0]}</b> autour de toi</p><p class="small" id="gct" style="color:#fffc">0 / 3</p><button class="btn pink" id="gok" style="min-height:56px">J'en ai trouvé une !</button>`);
    let n = 0; const ct = z.querySelector('#gct'), ok = z.querySelector('#gok');
    ok.addEventListener('click', () => { n++; ct.textContent = n + ' / 3'; if (n >= 3) { ok.disabled = true; finish(700); } });
  };
  INIT.colorier = function (z) {
    z.style.justifyContent = 'flex-start';
    const pal = ['#ff8fab', '#ffc93c', '#9ff0d2', '#8fd3ff', '#c8b6ff', '#fb923c', '#ef4444', '#ffffff'];
    const parts = [['trunk', '<rect data-p x="54" y="66" width="16" height="50" rx="6" fill="#8a5a3b"/>'], ['c0', '<circle data-p cx="62" cy="46" r="36" fill="#7e55e8"/>'], ['c1', '<circle data-p cx="38" cy="58" r="22" fill="#9a78f5"/>'], ['c2', '<circle data-p cx="88" cy="58" r="22" fill="#9a78f5"/>']].map(x => x[1]);
    const sq = [[62, 22], [38, 40], [86, 40], [62, 48], [30, 64], [94, 64], [46, 66], [78, 66]].map(p => `<circle data-p cx="${p[0]}" cy="${p[1]}" r="8" fill="#ffffff" stroke="#3a1b6e" stroke-width="1.5"/>`);
    z.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 124 124" style="width:min(80vw,340px);height:auto;touch-action:manipulation">${parts.concat(sq).join('')}<rect x="10" y="112" width="104" height="6" rx="3" fill="#b9a0ff"/></svg><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center" id="gpal">${pal.map((c, i) => `<button data-c="${c}" aria-label="Couleur ${i + 1}" style="width:48px;height:48px;border-radius:50%;border:4px solid #fff0;background:${c}"></button>`).join('')}</div><button class="btn pink" id="gok">J'ai fini</button>`);
    let cur = pal[0]; const pb = z.querySelectorAll('#gpal button');
    const mark = () => pb.forEach(b => { b.style.borderColor = b.dataset.c === cur ? '#3a1b6e' : '#fff0'; }); mark();
    pb.forEach(b => b.addEventListener('click', () => { cur = b.dataset.c; mark(); }));
    z.querySelectorAll('[data-p]').forEach(e => e.addEventListener('click', () => e.setAttribute('fill', cur)));
    z.querySelector('#gok').addEventListener('click', () => finish(100));
  };
  INIT.puzzle = function (z) {
    z.style.justifyContent = 'flex-start';
    const uri = "url('data:image/svg+xml;utf8," + encodeURIComponent(tree(8, 300).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"').replace('role="img"', '').replace(/<rect x="10" y="112"/, '<rect x="10" y="112"')).replace(/'/g, '%27') + "')";
    let order = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]); while (order.every((v, i) => v === i)) order = shuffle(order);
    z.insertAdjacentHTML('beforeend', '<div id="gpz" style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;width:min(80vw,330px);background:#fff3;padding:4px;border-radius:14px"></div><p class="small" id="gct" style="color:#fffc"></p>');
    const box = z.querySelector('#gpz'); let sel = -1;
    const draw = () => {
      box.innerHTML = order.map((v, i) => `<button data-i="${i}" aria-label="Morceau" style="aspect-ratio:1;border:${sel === i ? '4px solid #ffc93c' : '0'};border-radius:8px;background:#fff ${uri} no-repeat;background-size:300% 300%;background-position:${(v % 3) * 50}% ${Math.floor(v / 3) * 50}%"></button>`).join('');
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.i;
        if (sel < 0) { sel = i; draw(); return; }
        if (sel !== i) { [order[sel], order[i]] = [order[i], order[sel]]; }
        sel = -1; draw();
        if (order.every((v, k) => v === k)) { box.querySelectorAll('button').forEach(x => { x.disabled = true; }); finish(900); }
      }));
    };
    draw();
  };

  Object.assign(A, {
    jeuGo: () => { G = { id: tonight().g, stage: 'intro', mission: '' }; ui.route = 'jeu'; render(); },
    jeuStart: () => { G.stage = 'play'; render(); },
    jeuOther: () => { const o = Object.keys(GAMES).filter(k => k !== G.id); G.id = pick(o); try { localStorage.setItem('jardin.jeu.' + today(), G.id); } catch (e) { /* ignoré */ } render(); },
    jeuQuit: () => { clr(); ui.route = 'home'; render(); },
    jeuProp: d => { S.jeux = [{ d: today(), g: d.g, u: Date.now() }]; save(); render(); toast('Jeu proposé pour ce soir : ' + GAMES[d.g].n); },
    jeuHasard: () => { S.jeux = []; save(); render(); toast('Le hasard choisira ce soir'); }
  });

  function pJeux() {
    const p = (S.jeux || []).find(x => x.d === today()), nm = S.settings.prenom || 'ta fille';
    return backBtn('p-menu', 'Menu') + pHead('Jeux du soir', 'Proposés à ' + nm + ' après « Avant de dormir »') +
      `<div class="card" style="margin-bottom:12px"><p class="small">Ce soir</p><p><b>${p && GAMES[p.g] ? GAMES[p.g].e + ' ' + esc(GAMES[p.g].n) + ' (choisi par un parent)' : 'Un jeu au hasard'}</b></p></div>
      <div class="col" style="gap:8px">${Object.keys(GAMES).map(k => `<button class="card row" data-a="jeuProp" data-g="${k}" style="width:100%;border:0;text-align:left;${p && p.g === k ? 'border:3px solid var(--vio)' : ''}"><span style="font-size:32px">${GAMES[k].e}</span><span class="grow"><b style="display:block">${esc(GAMES[k].n)}</b><span class="small">${esc(GAMES[k].d)}</span></span><span class="pill" style="background:var(--pink)">${p && p.g === k ? 'Choisi' : 'Proposer'}</span></button>`).join('')}</div>
      <button class="btn line block" data-a="jeuHasard" style="margin-top:12px">Laisser le hasard choisir</button>`;
  }

  const _screen = window.screen;
  window.screen = function () {
    if (ui.mode === 'child' && ui.route === 'jeu') return view();
    if (ui.mode === 'parent' && ui.route === 'p-jeux') return pJeux();
    let h = _screen();
    if (ui.mode === 'child' && ui.route === 'dodo') {
      const t = tonight(), g = GAMES[t.g];
      h = h.replace('<button class="btn pink block" data-a="go" data-r="home">Bonne nuit', `<button class="card row" data-a="jeuGo" style="width:100%;border:0;text-align:left"><span style="font-size:36px">${g.e}</span><span class="grow"><span class="small" style="display:block">Un petit jeu pour se détendre ?</span><b>${esc(g.n)}</b></span><span class="pill" style="background:var(--pink)">Jouer</span></button><button class="btn pink block" data-a="go" data-r="home">Bonne nuit`);
    }
    if (ui.mode === 'parent' && ui.route === 'p-menu') {
      h = h.replace('<button class="btn line block" data-a="unlock"', `<button class="card row" data-a="go" data-r="p-jeux" style="width:100%;border:0;text-align:left;margin-top:10px"><span style="font-size:28px">🎮</span><span class="grow"><b style="display:block">Jeux du soir</b><span class="small">Proposer un jeu à ${esc(S.settings.prenom || 'ta fille')}</span></span></button><button class="btn line block" data-a="unlock"`);
    }
    return h;
  };
  const _render = window.render;
  window.render = function () {
    if (!(ui.mode === 'child' && ui.route === 'jeu')) clr();
    _render();
    if (ui.mode === 'child' && ui.route === 'jeu' && G.stage === 'play') { clr(); const z = document.getElementById('gz'); if (z && INIT[G.id]) INIT[G.id](z); }
  };
})();
