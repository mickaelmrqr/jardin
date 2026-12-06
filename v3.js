'use strict';
(function () {
  const wKey = w => 'w|' + w.d + '|' + w.t + '|' + w.k;
  const mtype = m => m.type === 'comportement' ? 'comportement' : 'action';
  const nom = () => S.settings.prenom || 'Elle';
  function purge() {
    const g = (S.gone || []).map(x => x.k);
    if (g.length && S.weather.some(w => g.includes(wKey(w)))) S.weather = S.weather.filter(w => !g.includes(wKey(w)));
  }
  const _exp = window.exportable;
  window.exportable = function () { purge(); return _exp(); };
  const NIV = { super: ['Super gentille', 2], gentille: ['Gentille', 1], moyen: ['Moyen', 0], crise: ['Crise', 0] };
  const nivOf = x => x.type === 'gentil' ? 'gentille' : (NIV[x.type] ? x.type : 'moyen');
  const momPts = x => { const n = nivOf(x); return n === 'super' ? 2 : n === 'gentille' ? 1 : (n === 'crise' && x.calme ? 1 : 0); };
  const behOf = d => { const l = S.moments.filter(x => x.d === d); return l.length ? l[l.length - 1] : null; };
  const behPts = d => { const b = behOf(d); return b ? momPts(b) : 0; };
  window.weekPoints = function (ds) {
    const a = weekStart(ds), b = addDays(a, 6); let p = 0;
    for (const e of S.log) if (e.d >= a && e.d <= b && e.st === 'done') { const m = mById(e.mid); if (m) p += m.pts; }
    for (let i = 0; i < 7; i++) p += behPts(addDays(a, i));
    return p;
  };
  const dayGained = t => missionsFor(t).reduce((a, m) => { const e = entry(t, m.id); return a + (e && e.st === 'done' ? m.pts : 0); }, 0) + behPts(t);
  const dayTotal = t => missionsFor(t).reduce((a, m) => a + m.pts, 0) + 2;
  const seenKey = () => 'jardin.seen.' + (ui.cid || ui.dataCid || '');
  const seen = () => { try { return JSON.parse(localStorage.getItem(seenKey()) || '[]'); } catch (e) { return []; } };
  const markSeen = k => { const s = seen(); if (!s.includes(k)) { s.push(k); try { localStorage.setItem(seenKey(), JSON.stringify(s.slice(-300))); } catch (e) { /* ignoré */ } } };
  const wn = w => wKey(w) + (w.parler ? '|P' : '');
  function notifs() {
    const out = [], sn = seen(), lim = addDays(today(), -3);
    S.weather.filter(w => w.d >= lim && !sn.includes(wn(w))).slice().reverse().forEach(w => out.push({
      kind: 'w', k: wn(w), wk: wKey(w), mk: w.k, prio: w.parler ? 0 : 3,
      t: w.parler ? nom() + ' veut en parler à un adulte' : 'Nouvelle météo : ' + mood(w.k).l, s: dateLabel(w.d) + ' à ' + w.t + (w.mot ? ' · ' + w.mot : '')
    }));
    S.requests.filter(r => r.st === 'pending' && !r.del).forEach(r => out.push({ kind: 'q', k: r.id, id: r.id, prio: 1, ic: I.chat, t: 'Nouvelle demande', s: r.txt }));
    const pend = S.log.filter(e => e.st === 'pending');
    if (pend.length) out.push({ kind: 'v', k: 'v', prio: 2, ic: I.check, t: pend.length + ' mission' + (pend.length > 1 ? 's' : '') + ' à valider', s: pend.map(e => (mById(e.mid) || { titre: '?' }).titre).slice(0, 3).join(', ') });
    if (hm() >= '18:00' && !behOf(today())) out.push({ kind: 'b', k: 'b', prio: 2, ic: I.heart, t: 'Comportement du jour à valider', s: 'À faire avant « Avant de dormir »' });
    S.rewards.filter(r => r.req && !r.used).forEach(r => out.push({ kind: 'r', k: r.id, prio: 2, ic: I.gift, t: 'Récompense demandée', s: r.txt }));
    return out.sort((a, b) => a.prio - b.prio);
  }
  function notifCard(n) {
    const icon = n.kind === 'w' ? wx(n.mk, 34) : `<span style="color:var(--vio)">${ico(n.ic, 28)}</span>`;
    return `<button class="card row" data-a="notif" data-kind="${n.kind}" data-k="${esc(n.k)}" data-wk="${esc(n.wk || '')}" style="width:100%;border:0;text-align:left;min-height:60px;${n.prio === 0 ? 'border:3px solid var(--pink)' : ''}">${icon}<span class="grow"><span style="display:block;font-size:16px;font-weight:700">${esc(n.t)}</span><span class="small">${esc(n.s)}</span></span><span class="pill" style="background:var(--pink)">Voir</span></button>`;
  }
  function notifBar(full) {
    const l = notifs(); if (!l.length) return full ? `<div class="card" style="margin-bottom:12px">Aucune notification. Tout est à jour.</div>` : '';
    const show = full ? l : l.slice(0, 3);
    return `<div class="col" style="gap:8px;margin-bottom:14px"><p class="lab" style="margin:0">${ico(I.heart, 16)} Notifications (${l.length})</p>${show.map(notifCard).join('')}${!full && l.length > 3 ? `<button class="btn soft sm" data-a="go" data-r="p-menu">+ ${l.length - 3} autres</button>` : ''}</div>`;
  }
  const pendCount = () => S.log.filter(e => e.st === 'pending').length;
  const kidBar = () => { const kids = ui.fam.enfants; return kids.length > 1 ? `<div class="wrap" style="margin-bottom:12px">${kids.map(k => chip(k.prenom, k.id === ui.cid, 'pickChild', `data-id="${k.id}"`)).join('')}</div>` : ''; };
  function tile(r, ic, t, s, n) {
    return `<button class="card" data-a="go" data-r="${r}" style="border:0;text-align:left;min-height:104px;display:flex;flex-direction:column;gap:4px;position:relative"><span style="color:var(--vio)">${ico(ic, 28)}</span><span style="font-size:17px;font-weight:700;line-height:1.15">${t}</span><span class="small" style="line-height:1.2">${s}</span>${n ? `<span class="pill" style="position:absolute;top:10px;right:10px;background:var(--pink)">${n}</span>` : ''}</button>`;
  }
  function pMenu() {
    const nw = notifs().filter(n => n.kind === 'w').length, rq = S.requests.filter(r => r.st === 'pending' && !r.del).length, rw = S.rewards.filter(r => r.req && !r.used).length;
    return pHead('Espace adulte', S.settings.prenom || '') + notifBar(true) +
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${tile('p-valider', I.check, 'À valider', 'Missions du jour', pendCount())}${tile('p-missions', I.list, 'Missions', 'Comportement et Action')}${tile('p-demandes', I.chat, 'Demandes', 'Reçues et menu', rq)}${tile('p-meteo', I.cloud, 'Météo', 'Humeurs et mots', nw)}${tile('p-moments', I.heart, 'Comportement', 'Note du jour à valider', behOf(today()) ? 0 : '!')}${tile('p-regles', I.rules, 'Règles', 'Si ça, alors ça')}${tile('p-recompenses', I.gift, 'Récompenses', 'Gagnées et demandées', rw)}${tile('p-famille', I.heart, 'Famille', 'Adultes, enfants, mots de passe')}${tile('p-reglages', I.gear, 'Réglages', 'Temps d\'écran')}</div>
      <button class="btn line block" data-a="unlock" style="margin-top:14px">Quitter l'espace adulte</button>`;
  }
  function pInfo() {
    const w = S.weather.find(x => wKey(x) === ui.infoK);
    if (!w) return backBtn('p-menu', 'Menu') + '<div class="card">Cette météo n\'existe plus.</div>';
    return backBtn('p-menu', 'Menu') + pHead('Météo de ' + (S.settings.prenom || 'ta fille')) +
      `<div class="card col" style="align-items:center;text-align:center;gap:6px">${wx(w.k, 96)}<p style="font-family:Fredoka;font-weight:500;font-size:24px">${esc(mood(w.k).l)}</p><p class="small">${esc(mood(w.k).s)}</p><p class="small">${esc(dateLabel(w.d))} à ${esc(w.t)}</p>${w.mot ? `<p style="font-size:18px">« ${esc(w.mot)} »</p>` : ''}${w.parler ? `<span class="pill" style="background:var(--pink)">Veut en parler à un adulte</span>` : ''}</div>
      <button class="btn block" style="margin-top:12px" data-a="go" data-r="p-menu">C'est noté</button>`;
  }
  function pRecompenses() {
    const ask = S.rewards.filter(r => r.req && !r.used), free = S.rewards.filter(r => !r.req && !r.used), used = S.rewards.filter(r => r.used).slice(-8).reverse();
    return backBtn('p-menu', 'Menu') + pHead('Récompenses') +
      `<h2 class="lab">Demandées</h2>${ask.length ? `<div class="col">${ask.map(r => `<div class="card vio row"><span class="grow" style="font-family:Fredoka;font-weight:500;font-size:19px">${esc(r.txt)}</span><button class="btn pink sm" data-a="rwOk" data-id="${r.id}">Accepter</button></div>`).join('')}</div>` : '<p class="small">Aucune demande.</p>'}
      <h2 class="lab">Gagnées, pas encore utilisées</h2>${free.length ? `<div class="col">${free.map(r => `<div class="card row"><span class="grow">${esc(r.txt)}</span><span class="small">${esc(dateLabel(r.d))}</span></div>`).join('')}</div>` : '<p class="small">Aucune.</p>'}
      <h2 class="lab">Déjà utilisées</h2>${used.length ? `<div class="col" style="gap:6px">${used.map(r => `<div class="card row"><span class="grow">${esc(r.txt)}</span><span class="small">${esc(dateLabel(r.ud || r.d))}</span></div>`).join('')}</div>` : '<p class="small">Aucune.</p>'}`;
  }
  window.pValider = function () {
    const t = today(), ms = missionsFor(t);
    const gained = dayGained(t), bh = behOf(t);
    const row = m => {
      const e = entry(t, m.id), st = e ? e.st : 'todo';
      const subs = m.subs.length ? `<div class="wrap">${m.subs.map((s, i) => `<span class="pill ${e && e.subs[i] ? 'ok' : 'later'}">${esc(s)}</span>`).join('')}</div>` : '';
      return `<div class="card col" style="gap:8px;${st === 'pending' ? 'border:3px solid var(--vio)' : ''}"><div class="row between"><span style="font-size:17px">${esc(m.titre)}</span><span style="color:var(--pink);font-size:15px">+${m.pts}</span></div>
      ${st === 'pending' ? `<p class="small">Elle dit l'avoir fait à ${esc(e.at)}${m.avant ? ` (horaire : avant ${esc(m.avant)})` : ''}</p>` : ''}${subs}
      <div class="row"><button class="chip grow" aria-pressed="${st === 'done'}" data-a="vSet" data-id="${m.id}" data-s="done" style="border-radius:14px">Fait</button><button class="chip grow pk" aria-pressed="${st === 'skip'}" data-a="vSet" data-id="${m.id}" data-s="skip" style="border-radius:14px">Pas aujourd'hui</button></div></div>`;
    };
    const act = ms.filter(m => mtype(m) === 'action'), beh = ms.filter(m => mtype(m) === 'comportement');
    const bcard = `<button class="card row" data-a="go" data-r="p-moments" style="width:100%;border:0;text-align:left;${bh ? '' : 'border:3px solid var(--vio)'}"><span style="color:var(--pink)">${ico(bh && nivOf(bh) !== 'crise' ? I.heart : I.cloud, 26)}</span><span class="grow"><span class="small" style="display:block">Comportement du jour</span><b>${bh ? esc(NIV[nivOf(bh)][0]) + ' (validé)' : 'À valider avant « Avant de dormir »'}</b></span><span class="pill" style="background:var(--pink)">${bh ? 'Modifier' : 'Valider'}</span></button>`;
    return pHead('À valider', fmtDate(t)) + bcard + (ms.length ? (act.length ? `<h2 class="lab">Actions</h2><div class="col">${act.map(row).join('')}</div>` : '') + (beh.length ? `<h2 class="lab">Comportements</h2><div class="col">${beh.map(row).join('')}</div>` : '') : '<div class="card">Aucune mission prévue aujourd\'hui.</div>') +
      `<div class="row" style="margin-top:14px"><p class="grow">${gained} squishy${gained > 1 ? 's' : ''} gagné${gained > 1 ? 's' : ''} aujourd'hui.</p><button class="btn sm" data-a="seeTree">Voir son arbre</button></div>`;
  };
  window.pMissions = function () {
    const rowOf = m => `<div class="card row" style="padding:4px 6px 4px 14px"><button class="grow" data-a="editMission" data-id="${m.id}" style="background:none;border:0;text-align:left;min-height:48px;padding:0"><span style="font-size:17px;display:block">${esc(m.titre)}</span><span class="small">${joursLabel(m.jours)}${m.avant ? ' · avant ' + m.avant : ''}${m.subs.length ? ' · ' + m.subs.length + ' gestes' : ''}</span></button><span style="color:var(--pink);font-size:14px">+${m.pts}</span>${sw(m.actif, 'toggleMission', `data-id="${m.id}"`, 'Activer ' + m.titre)}</div>`;
    const act = S.missions.filter(m => mtype(m) === 'action'), beh = S.missions.filter(m => mtype(m) === 'comportement');
    const nAct = act.filter(m => m.actif).length;
    return pHead('Missions', 'Choisis le type de chaque mission') +
      `<h2 class="lab">Actions <span class="small">(conseillé : 4 à 5 maximum)</span></h2><div class="col" style="gap:6px">${act.length ? act.map(rowOf).join('') : '<p class="small">Aucune action.</p>'}</div>
      <p class="small" style="margin-top:6px;${nAct > 5 ? 'color:var(--pink);font-weight:700' : ''}">${nAct} action${nAct > 1 ? 's' : ''} active${nAct > 1 ? 's' : ''}${nAct > 5 ? ' : c\'est beaucoup, désactive-en pour en garder 4 ou 5.' : nAct >= 4 ? ' : parfait.' : '.'}</p>
      <h2 class="lab">Comportements <span class="small">(nombre illimité)</span></h2><div class="col" style="gap:6px">${beh.length ? beh.map(rowOf).join('') : '<p class="small">Aucun comportement.</p>'}</div>
      <button class="btn soft block" style="margin-top:12px" data-a="editMission" data-id="">${ico(I.plus, 22, 3)}Ajouter une mission</button>`;
  };
  window.missionForm = function () {
    const f = ui.form, nAct = S.missions.filter(m => m.actif && mtype(m) === 'action' && m.id !== f.id).length;
    return backBtn('p-missions') + `<h1 class="title" style="font-size:26px">${f.id ? 'Modifier la mission' : 'Nouvelle mission'}</h1>
  <label class="f" for="f-titre">Mission</label><input id="f-titre" type="text" data-f="titre" value="${esc(f.titre)}" maxlength="60">
  <label class="f">Type</label><div class="wrap">${chip('Action', f.type !== 'comportement', 'fSet', 'data-k="type" data-v="action"')}${chip('Comportement', f.type === 'comportement', 'fSet', 'data-k="type" data-v="comportement"')}</div>
  <p class="small" style="margin-top:6px">${f.type === 'comportement' ? 'Comportement : une attitude à encourager. Nombre illimité.' : 'Action : quelque chose à faire (devoirs, ranger…). 4 à 5 maximum conseillées.'}${f.type !== 'comportement' && f.actif && nAct >= 5 ? ' <b style="color:var(--pink)">Tu as déjà ' + nAct + ' actions actives.</b>' : ''}</p>
  <label class="f">Squishies gagnés</label><div class="wrap">${[1, 2, 3, 4].map(n => chip(String(n), f.pts === n, 'fSet', `data-k="pts" data-v="${n}"`)).join('')}</div>
  <label class="f">Jours</label><div class="wrap">${DL.map((d, i) => chip(d + ' ' + DAYFULL[i].slice(1, 3), f.jours.includes(i + 1), 'fDay', `data-v="${i + 1}"`)).join('')}</div>
  <div class="row between" style="margin-top:12px"><span>Horaire à respecter</span>${sw(f.horaire, 'fToggle', 'data-k="horaire"', 'Horaire à respecter')}</div>
  ${f.horaire ? `<label class="f" for="f-avant">Avant</label><input id="f-avant" type="time" data-f="avant" value="${esc(f.avant || '18:00')}">` : ''}
  <label class="f" for="f-subs">Gestes à cocher (un par ligne, facultatif)</label><textarea id="f-subs" data-f="subs">${esc(f.subs)}</textarea>
  <div class="row between" style="margin-top:12px"><span>Mission active</span>${sw(f.actif, 'fToggle', 'data-k="actif"', 'Mission active')}</div>
  <div class="col" style="margin-top:16px"><button class="btn block" data-a="saveMission">Enregistrer</button>${f.id ? `<button class="btn line block" data-a="delMission">${ico(I.trash, 20)}Supprimer cette mission</button>` : ''}</div>`;
  };
  const _edit = A.editMission;
  A.editMission = d => { _edit(d); const m = d.id ? mById(d.id) : null; ui.form.type = m ? mtype(m) : 'action'; render(); };
  A.saveMission = () => {
    const f = ui.form, titre = (f.titre || '').trim(); if (!titre) return toast('Écris le nom de la mission');
    if (!f.jours.length) return toast('Choisis au moins un jour');
    const o = { titre, pts: f.pts, jours: f.jours.slice().sort(), avant: f.horaire ? (f.avant || '18:00') : '', subs: (f.subs || '').split('\n').map(x => x.trim()).filter(Boolean), actif: f.actif, type: f.type === 'comportement' ? 'comportement' : 'action' };
    if (f.id) Object.assign(mById(f.id), o); else S.missions.push(Object.assign({ id: 'm' + uid() }, o));
    save(); ui.form = null; ui.route = 'p-missions'; render();
    if (o.type === 'action' && S.missions.filter(m => m.actif && mtype(m) === 'action').length > 5) toast('Plus de 5 actions actives : pense à en désactiver');
  };
  window.pMoments = function () {
    const f = ui.form, recent = S.moments.slice(-8).reverse();
    const lbl = { super: '+2 squishies', gentille: '+1 squishy', moyen: 'Aucun squishy', crise: 'Aucun squishy perdu' };
    let form = '';
    if (f && NIV[f.type]) {
      form = `<div class="card col" style="margin-top:12px"><p class="lab" style="margin:0">${NIV[f.type][0]} : ${lbl[f.type]}</p>`;
      if (f.type === 'crise') form += `<label class="f">Ce qui l'a déclenchée</label><div class="wrap">${TRIGS.map(x => chip(x, f.trig === x, 'fSet', `data-k="trig" data-v="${esc(x)}"`)).join('')}</div><label class="f">Ce qui a aidé</label><div class="wrap">${AIDES.map(x => chip(x, f.aide.includes(x), 'fAide', `data-v="${esc(x)}"`)).join('')}</div><div class="row between" style="margin-top:8px"><span>Retour au calme réussi : +1 squishy</span>${sw(f.calme, 'fToggle', 'data-k="calme"', 'Retour au calme réussi')}</div>`;
      else form += `<label class="f" for="f-note">Précision (facultatif)</label><input id="f-note" type="text" data-f="note" value="${esc(f.note)}" maxlength="120">`;
      form += `<button class="btn block" data-a="saveMoment">Enregistrer</button></div>`;
    }
    const b = (k, cls, ic) => `<button class="btn ${cls} block" style="min-height:64px;justify-content:flex-start" data-a="momentStart" data-k="${k}">${ic}${NIV[k][0]}<span class="small" style="margin-left:auto;color:inherit">${lbl[k]}</span></button>`;
    const bh = behOf(today());
    const status = `<div class="card row" style="margin-bottom:12px;${bh ? '' : 'border:3px solid var(--vio)'}"><span style="color:var(--pink)">${bh ? (nivOf(bh) === 'crise' ? wx('orage', 30) : ico(nivOf(bh) === 'moyen' ? I.cloud : I.heart, 26)) : ico(I.cloud, 26)}</span><div class="grow"><p class="small">Comportement d'aujourd'hui (1 par jour)</p><p><b>${bh ? esc(NIV[nivOf(bh)][0]) + ' · validé à ' + esc(bh.t) : 'Pas encore validé'}</b></p></div></div>`;
    return pHead('Comportement du jour', bh ? 'Tu peux le modifier : le dernier choix compte.' : 'Choisis le niveau de la journée. Lola le verra, puis pourra faire « Avant de dormir ».') + status +
      `<div class="col">${b('super', 'pink', ico(I.heart, 26, 2.4))}${b('gentille', 'soft', ico(I.heart, 26, 2.4))}${b('moyen', 'soft', ico(I.cloud, 26, 2.4))}${b('crise', 'ink', wx('orage', 30))}</div>` + form +
      `<h2 class="lab">Historique</h2><div class="col" style="gap:6px">${recent.length ? recent.map(x => { const n = nivOf(x); return `<div class="card row">${n === 'crise' ? wx('orage', 30) : `<span style="color:var(--pink)">${ico(n === 'moyen' ? I.cloud : I.heart, 24)}</span>`}<div class="grow"><p class="small">${esc(dateLabel(x.d))} à ${esc(x.t)}</p><p><b>${NIV[n][0]}</b>${x.note ? ' · ' + esc(x.note) : ''}${n === 'crise' ? (x.trig ? ' · ' + esc(x.trig) : '') + ((x.aide || []).length ? ' · a aidé : ' + esc(x.aide.join(', ')) : '') + (x.calme ? ' · retour au calme' : '') : ''}</p></div></div>`; }).join('') : '<p class="small">Rien noté pour le moment.</p>'}</div>`;
  };
  A.momentStart = d => { ui.form = { type: d.k, note: '', trig: '', aide: [], calme: true }; ui.route = 'p-moments'; render(); };
  A.saveMoment = () => {
    const f = ui.form;
    S.moments.push({ d: today(), t: hm(), type: f.type, note: (f.note || '').trim(), trig: f.trig || '', aide: f.aide || [], calme: f.type === 'crise' ? !!f.calme : false });
    evalRewards(); save(); ui.form = null; render();
    toast(f.type === 'super' ? 'Comportement validé : +2 squishies' : f.type === 'gentille' ? 'Comportement validé : +1 squishy' : f.type === 'crise' ? 'Comportement validé. Aucun squishy perdu.' : 'Comportement validé.');
  };
  function pMeteoParent() {
    const list = S.weather.slice(-20).reverse();
    return histoView(true) + `<h2 class="lab">Toutes les météos</h2><div class="col" style="gap:6px">${list.length ? list.map(w => `<div class="card row" style="padding:6px 6px 6px 14px">${wx(w.k, 34)}<div class="grow"><p class="small">${esc(dateLabel(w.d))} à ${esc(w.t)}${w.parler ? ' · veut en parler' : ''}</p><p>${esc(w.mot || mood(w.k).l)}</p></div><button class="btn soft sm" data-a="delWeather" data-wk="${esc(wKey(w))}" aria-label="Supprimer cette météo">${ico(I.trash, 18)}</button></div>`).join('') : '<p class="small">Aucune météo.</p>'}</div>`;
  }
  Object.assign(A, {
    delWeather: d => { ui.modal = { type: 'confirm', title: 'Supprimer cette météo ?', text: 'Elle disparaît aussi des autres appareils.', cb: () => { S.gone = (S.gone || []).concat([{ k: d.wk, u: Date.now() }]); purge(); save(); render(); toast('Météo supprimée'); } }; render(); },
    notif: d => {
      if (d.kind === 'w') { markSeen(d.k); ui.infoK = d.wk; ui.route = 'p-info'; render(); }
      else if (d.kind === 'q') { A.reply({ id: d.k }); }
      else if (d.kind === 'v') { ui.route = 'p-valider'; render(); }
      else if (d.kind === 'b') { ui.route = 'p-moments'; render(); }
      else { ui.route = 'p-recompenses'; render(); }
    }
  });
  window.childHome = function () {
    const t = today(), ms = missionsFor(t), n = dayGained(t), tot = dayTotal(t), bh = behOf(t);
    const ws = S.weather.filter(x => x.d === t), m = ws.length ? ws[ws.length - 1] : null, rw = S.rewards.find(r => !r.used);
    const nm = S.settings.prenom ? ' ' + esc(S.settings.prenom) : '';
    const act = ms.filter(x => mtype(x) === 'action'), beh = ms.filter(x => mtype(x) === 'comportement');
    return `<div class="home">
  <div class="head row between"><div><h1 class="title">Salut${nm} !</h1><p class="subt">${esc(fmtDate(t))}</p></div>
    <button class="btn soft sm" data-a="lock" aria-label="Espace parents">${ico(I.lock, 22)}</button></div>
  <div class="col">
    <div class="card row">${wx(m ? m.k : 'nuageux', 52)}<div class="grow"><p class="small">Ma météo ${ws.length > 1 ? 'du jour (' + ws.length + ')' : 'du moment'}</p><p style="font-family:Fredoka;font-weight:500;font-size:21px">${m ? esc(mood(m.k).l) : 'Pas encore choisie'}</p>${ws.length > 1 ? `<div class="row" style="gap:2px;margin-top:2px">${ws.map(w => wx(w.k, 24)).join('')}</div>` : ''}</div><button class="btn soft sm" data-a="go" data-r="meteo">${m ? 'Ajouter' : 'Choisir'}</button></div>
    <div class="card soft" style="border-radius:26px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:18px">
      ${tree(n, 300).replace('<svg', '<svg style="width:min(84vw,330px);height:auto"')}
      <p style="font-family:Fredoka;font-weight:500;font-size:24px">${n} / ${tot} squishies</p>
      <p class="small" style="font-size:15px">${n >= tot ? 'Journée parfaite, bravo !' : 'Squishies gagnés aujourd\'hui, sur ceux possibles'}</p>
      <div class="bar" style="width:100%"><i style="width:${tot ? Math.min(100, Math.round(n / tot * 100)) : 0}%"></i></div>
    </div>
    <div class="card row" style="${bh ? '' : 'border:3px dashed var(--vio)'}"><span style="color:var(--pink)">${bh ? (nivOf(bh) === 'crise' ? wx('orage', 36) : ico(nivOf(bh) === 'moyen' ? I.cloud : I.heart, 32)) : ico(I.cloud, 32)}</span><div class="grow"><p class="small">Mon comportement du jour</p><p style="font-family:Fredoka;font-weight:500;font-size:21px">${bh ? esc(NIV[nivOf(bh)][0]) : 'En attente d\'un parent'}</p><p class="small">${bh ? 'Validé par un parent' + (momPts(bh) ? ' · +' + momPts(bh) + (momPts(bh) > 1 ? ' squishies' : ' squishy') : '') : 'Un parent doit le valider'}</p></div></div>
    <div class="tabonly"><button class="btn pink" data-a="go" data-r="demandes" style="flex:1;padding:0 8px">Faire une demande</button><button class="btn ink" data-a="dodo" style="flex:1;padding:0 8px;${bh ? '' : 'opacity:.55'}">🌙 Avant de dormir</button></div>${bh ? '' : '<p class="small tabonly" style="text-align:center">Avant de dormir : disponible quand un parent a validé ton comportement.</p>'}
  </div>
  <div class="col">
    <h2 class="lab" style="margin:0">Mes missions du jour</h2>
    ${act.length ? act.map(x => missionRow(x, t)).join('') : (beh.length ? '' : '<div class="card">Pas de mission aujourd\'hui. Profite !</div>')}
    ${beh.length ? `<h2 class="lab" style="margin:6px 0 0">Mes comportements</h2>${beh.map(x => missionRow(x, t)).join('')}` : ''}
    ${rw ? `<div class="card vio row" style="gap:12px"><span class="dot done" style="width:40px;height:40px;border-radius:20px;background:var(--viol);color:var(--vio)">${ico(I.gift, 24)}</span><div class="grow"><p class="small">Ma récompense</p><p style="font-family:Fredoka;font-weight:500;font-size:19px">${esc(rw.txt)}</p></div><button class="btn pink sm" data-a="useReward" data-id="${rw.id}">Utiliser</button></div>` : ''}
    <div class="phoneonly col" style="gap:8px"><button class="btn pink block" data-a="go" data-r="demandes" style="margin-top:4px">Faire une demande</button>
    <button class="btn ink block" data-a="dodo" style="min-height:60px;font-size:20px;${bh ? '' : 'opacity:.55'}">🌙 Avant de dormir</button>${bh ? '' : '<p class="small" style="text-align:center">Disponible quand un parent a validé ton comportement.</p>'}</div>
  </div></div>`;
  };
  window.childMeteo = function () {
    const cur = ui.sel || null, ws = S.weather.filter(x => x.d === today());
    return cHead('Ma météo', 'Quel temps fait-il dans ton cœur ?') +
      (ws.length ? `<div class="card row" style="margin-bottom:10px;flex-wrap:wrap"><span class="small">Aujourd'hui :</span>${ws.map(w => `<span class="row" style="gap:2px">${wx(w.k, 28)}<span class="small">${esc(w.t)}</span></span>`).join('')}</div>` : '') +
      `<div class="moods">${MOODS.map(m => `<button class="mood" aria-pressed="${cur === m.k}" data-a="pickMood" data-k="${m.k}">${wx(m.k, 54)}<b>${m.l}</b><span>${m.s}</span></button>`).join('')}</div>
    <label class="f" for="mot">Ajouter un mot, si tu veux (facultatif)</label><input id="mot" type="text" data-f="mot" maxlength="140" value="${esc((ui.form && ui.form.mot) || '')}">
    <button class="btn pink block" style="margin-top:14px" data-a="saveMood" ${cur ? '' : 'disabled'}>${ws.length ? 'Ajouter cette météo' : 'Valider ma météo'}</button>`;
  };
  A.saveMood = () => {
    const k = ui.sel; if (!k) return;
    if (S.weather.some(w => w.d === today() && w.t === hm() && w.k === k)) { toast('Déjà noté'); return; }
    S.weather.push({ d: today(), t: hm(), k, mot: ((ui.form && ui.form.mot) || '').trim(), parler: false }); save(); ui.sel = null; ui.form = null;
    if (k === 'soleil') { ui.route = 'home'; render(); toast('Super !'); } else { ui.tipK = k; ui.route = 'conseils'; render(); }
  };
  const MV = { soleil: 1, nuageux: .6, vent: .4, brouillard: .4, pluie: .3, orage: .2 };
  function stats() {
    const t = today(), ms = missionsFor(t), isDone = m => { const e = entry(t, m.id); return e && (e.st === 'done' || e.st === 'pending'); };
    const missed = ms.filter(m => !isDone(m)), ws = S.weather.filter(x => x.d === t), mo = behOf(t) ? [behOf(t)] : [];
    const reqs = S.requests.filter(r => !r.del && (r.d === t || r.rd === t));
    const sM = ms.length ? (ms.length - missed.length) / ms.length : .6;
    const sW = ws.length ? ws.reduce((a, w) => a + (MV[w.k] || .5), 0) / ws.length : .6;
    const kv = { super: 1, gentille: .75, moyen: .5, crise: .15 };
    const sK = mo.length ? mo.reduce((a, x) => a + kv[nivOf(x)], 0) / mo.length : .6;
    const score = Math.round((sM * .4 + sW * .25 + sK * .25 + .1 * (reqs.some(r => r.st === 'non') ? .4 : .8)) * 100);
    const lvl = score >= 85 ? 5 : score >= 70 ? 4 : score >= 55 ? 3 : score >= 40 ? 2 : 1;
    return { t, ms, missed, ws, mo, reqs, score, lvl };
  }
  function dodoView() {
    const s = stats(), n = S.settings.prenom || '', last = s.ws[s.ws.length - 1];
    let wm;
    if (!s.ws.length) wm = "Tu n'as pas noté ta météo aujourd'hui. Demain matin, pense à choisir comment tu te sens.";
    else if (s.ws.every(w => w.k === 'soleil')) wm = 'Ta journée a été ensoleillée. Garde ce sourire dans ta tête pour t\'endormir.';
    else if (MV[last.k] >= .6) wm = s.ws.some(w => MV[w.k] < .6) ? 'Il y a eu de la météo difficile, puis ça s\'est calmé. Tu as su passer à travers, bravo.' : 'Quelques nuages aujourd\'hui. Une bonne nuit, et demain ça ira encore mieux.';
    else wm = { orage: 'Il y avait de l\'orage aujourd\'hui. Respire 3 grandes fois : l\'orage s\'en va pendant la nuit.', pluie: 'Il a plu dans ton cœur. Demande un câlin, et demain le ciel sera plus clair.', vent: 'Ça bougeait beaucoup en toi. Fais 3 respirations lentes, ton corps va se poser.', brouillard: 'Un peu de brouillard aujourd\'hui. Si une inquiétude reste, dis-la à un grand maintenant.' }[last.k];
    if (s.ws.some(w => w.parler)) wm += ' N\'oublie pas d\'en parler à un grand.';
    let mm;
    if (!s.ms.length) mm = "Pas de mission aujourd'hui : profite du repos.";
    else if (!s.missed.length) mm = 'Toutes tes missions sont faites. Bravo !';
    else mm = `Il en reste : ${s.missed.slice(0, 3).map(m => m.titre).join(', ')}. Ce n'est pas grave. Demain, commence par « ${s.missed[0].titre} » dès le matin, tu peux y arriver.`;
    const rq = s.reqs; let qm;
    if (!rq.length) qm = "Tu n'as pas fait de demande aujourd'hui.";
    else qm = rq.map(r => r.st === 'oui' ? `Oui pour « ${r.txt} » : profites-en !` : r.st === 'non' ? `Pas ce soir pour « ${r.txt} ». C'est normal d'être déçue, tu pourras redemander demain.` : r.st === 'plus' ? `« ${r.txt} » : c'est pour plus tard.` : `« ${r.txt} » : un grand va te répondre.`).join(' ');
    const lv = s.mo.map(nivOf); let km;
    if (!lv.length) km = 'Pense à un petit geste gentil pour demain.';
    else if (lv.includes('crise') && (lv.includes('super') || lv.includes('gentille'))) km = 'Il y a eu des hauts et des bas : de la gentillesse et une crise. Tout le monde a des jours comme ça. Tu peux être fière de tes bons moments.';
    else if (lv.includes('crise')) km = 'Il y a eu une crise aujourd\'hui. Ça arrive à tout le monde. Demain, on recommence tout doucement.';
    else if (lv.includes('super')) km = 'Tu as été super gentille aujourd\'hui, c\'est magnifique !';
    else if (lv.includes('gentille')) km = 'Tu as été gentille aujourd\'hui, merci !';
    else km = 'Côté gentillesse, une journée moyenne. Demain, essaie un petit geste gentil dès le matin.';
    const head = ['', ['🌙', 'Une journée difficile'], ['🤗', 'Une journée pas facile'], ['🌈', 'Une journée correcte'], ['🎉', 'Une belle journée'], ['🎆', 'Une journée au top !']][s.lvl];
    const end = ['', 'Les journées dures font partie de la vie. Tu es aimée, quoi qu\'il arrive. Demain, on repart à zéro.', 'Tu as essayé, et c\'est ce qui compte. Un câlin, et au lit.', 'Une journée correcte. Demain sera encore mieux.', 'Belle journée, dors bien.', 'Quelle journée ! Tu peux t\'endormir fière de toi.'][s.lvl];
    const card = (ic, ttl, tx) => `<div class="card row" style="align-items:flex-start;gap:12px"><span style="flex:none">${ic}</span><div><p class="small">${ttl}</p><p style="line-height:1.4">${esc(tx)}</p></div></div>`;
    return `<div style="text-align:center;margin-bottom:12px"><div style="font-size:54px">${head[0]}</div><h1 class="title">${head[1]}${n ? ', ' + esc(n) : ''}</h1><p class="subt">Voilà ce que je retiens de ta journée</p></div>
    <div class="col">${card(last ? wx(last.k, 36) : wx('nuageux', 36), 'Ta météo', wm)}${card(`<span style="color:var(--vio)">${ico(I.check, 30)}</span>`, 'Tes missions', mm)}${card(`<span style="color:var(--vio)">${ico(I.chat, 30)}</span>`, 'Tes demandes', qm)}${card(`<span style="color:var(--pink)">${ico(I.heart, 30)}</span>`, 'Ta gentillesse', km)}
    <div class="card vio" style="text-align:center;font-family:Fredoka;font-weight:500;font-size:19px;line-height:1.35">${esc(end)}</div>
    <button class="btn pink block" data-a="go" data-r="home">Bonne nuit 🌙</button><button class="btn soft block" data-a="dodoAgain">Revoir l'animation</button></div>`;
  }
  const FXC = ['#FF8FAB', '#FFC93C', '#9FF0D2', '#8FD3FF', '#C8B6FF', '#FFFFFF', '#FFB48A'];
  const BG = ['', 'linear-gradient(#0d1233,#26306b)', 'linear-gradient(#5a2a5e,#e58fa0)', 'linear-gradient(#7ec8ff,#ffe9a8)', 'linear-gradient(#3a1b6e,#9a5be0)', 'linear-gradient(#070a22,#1a1040)'];
  const MSG = ['', ['Demain est un nouveau jour', 'On y va doucement. Je suis fier de toi.'], ['Tu as fait de ton mieux', 'Un gros câlin pour toi.'], ['Une belle journée', 'Tu avances bien.'], ['Super journée !', 'Bravo, tu as assuré !'], ['Journée incroyable !', 'Feux d\'artifice pour toi !']];
  let fxTimers = [];
  function fxStop() { fxTimers.forEach(t => { clearInterval(t); clearTimeout(t); }); fxTimers = []; const e = document.getElementById('dodofx'); if (e) e.remove(); }
  function playFx(lvl, done) {
    fxStop();
    if (!document.getElementById('v3-css')) {
      const st = document.createElement('style'); st.id = 'v3-css';
      st.textContent = `#dodofx{position:fixed;inset:0;z-index:100;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;font-family:Fredoka,sans-serif;animation:fxin .4s}
#dodofx .fxt{position:relative;z-index:3;font-size:clamp(28px,8vw,52px);font-weight:600;padding:0 20px;text-shadow:0 2px 12px rgba(0,0,0,.35);animation:pop .8s .3s both}
#dodofx .fxs{position:relative;z-index:3;font-size:clamp(17px,4.5vw,24px);margin-top:10px;padding:0 24px;animation:pop .8s .7s both}
#dodofx .fxp{position:absolute;left:0;bottom:0;height:6px;background:rgba(255,255,255,.85);width:100%;transform-origin:left;animation:fxbar 9s linear forwards}
#dodofx .fxk{position:absolute;bottom:18px;left:0;right:0;font-size:13px;opacity:.7;z-index:3}
#dodofx .sp{position:absolute;width:7px;height:7px;border-radius:50%;animation:fw 1.5s ease-out forwards}
#dodofx .cf{position:absolute;top:-20px;width:10px;height:16px;animation:fall linear forwards}
#dodofx .st{position:absolute;width:5px;height:5px;background:#fff;border-radius:50%;animation:tw 2s ease-in-out infinite}
#dodofx .fl{position:absolute;bottom:-30px;animation:rise 3s ease-in forwards;font-size:28px}
#dodofx .big{position:relative;z-index:2;animation:beat 1.1s ease-in-out infinite}
@keyframes fxin{from{opacity:0}to{opacity:1}}@keyframes pop{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:scale(1)}}
@keyframes fxbar{to{transform:scaleX(0)}}@keyframes fw{to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}
@keyframes fall{to{transform:translateY(110vh) rotate(720deg)}}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
@keyframes rise{to{transform:translateY(-110vh) translateX(var(--dx));opacity:0}}@keyframes beat{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
@keyframes spin{to{transform:rotate(360deg)}}@keyframes draw{from{stroke-dashoffset:400}to{stroke-dashoffset:0}}@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@media (prefers-reduced-motion:reduce){#dodofx *{animation-duration:.01s!important;animation-iteration-count:1!important}}`;
      document.head.appendChild(st);
    }
    const el = document.createElement('div'); el.id = 'dodofx'; el.style.background = BG[lvl];
    const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
    const stars = c => Array.from({ length: c }, () => `<i class="st" style="left:${rnd(0, 100)}%;top:${rnd(0, 75)}%;animation-delay:${rnd(0, 2)}s"></i>`).join('');
    const nm = S.settings.prenom ? ', ' + S.settings.prenom : '';
    let scene = '';
    if (lvl === 5) scene = stars(30);
    if (lvl === 4) scene = stars(14) + `<div class="big" style="font-size:90px;animation:spin 3s linear infinite">⭐</div>`;
    if (lvl === 3) scene = `<svg viewBox="0 0 200 110" style="position:relative;z-index:2;width:min(86vw,420px)">${['#FF5D8F', '#FFA23C', '#FFD93C', '#5BD98B', '#4FB3FF', '#9A6BFF'].map((c, i) => `<path d="M${10 + i * 7} 105A${90 - i * 7} ${90 - i * 7} 0 0 1 ${190 - i * 7} 105" fill="none" stroke="${c}" stroke-width="7" stroke-dasharray="400" style="animation:draw 1.8s ${i * .15}s both"/>`).join('')}</svg><div style="position:absolute;top:8%;right:8%;font-size:64px;animation:spin 8s linear infinite">☀️</div>`;
    if (lvl === 2) scene = `<div class="big" style="font-size:110px">💗</div>`;
    if (lvl === 1) scene = stars(40) + `<div style="position:relative;z-index:2;font-size:96px;animation:bob 3s ease-in-out infinite">🌙</div>`;
    el.innerHTML = scene + `<div class="fxt">${esc(MSG[lvl][0])}${esc(nm)}</div><div class="fxs">${esc(MSG[lvl][1])}</div><div class="fxk">Touche pour passer</div><div class="fxp"></div>`;
    document.body.appendChild(el);
    const add = h => { const d = document.createElement('div'); d.innerHTML = h; el.appendChild(d.firstChild); };
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      if (lvl === 5) fxTimers.push(setInterval(() => { const x = rnd(15, 85), y = rnd(12, 55), col = pick(FXC); const g = document.createElement('div'); g.style.cssText = `position:absolute;left:${x}%;top:${y}%`; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = rnd(60, 110); const sp = document.createElement('i'); sp.className = 'sp'; sp.style.cssText = `background:${col};--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px`; g.appendChild(sp); } el.appendChild(g); setTimeout(() => g.remove(), 1600); }, 380));
      if (lvl === 4) for (let i = 0; i < 60; i++) add(`<i class="cf" style="left:${rnd(0, 100)}%;background:${pick(FXC)};animation-duration:${rnd(2, 4)}s;animation-delay:${rnd(0, 2)}s"></i>`);
      if (lvl === 2) fxTimers.push(setInterval(() => add(`<span class="fl" style="left:${rnd(5, 90)}%;--dx:${rnd(-30, 30)}px">${pick(['💗', '💕', '🤍', '✨'])}</span>`), 280));
      if (lvl === 1) fxTimers.push(setInterval(() => add(`<span class="fl" style="left:${rnd(55, 85)}%;--dx:${rnd(-20, 20)}px;font-size:22px">${pick(['z', 'Z', '💤'])}</span>`), 700));
    }
    let ended = false;
    const end = () => { if (ended) return; ended = true; fxStop(); done(); };
    el.addEventListener('click', end);
    fxTimers.push(setTimeout(end, reduce ? 2500 : 9000));
  }
  Object.assign(A, {
    dodo: () => { if (!behOf(today())) { toast('Un parent doit d\'abord valider ton comportement'); return; } const l = stats().lvl; playFx(l, () => { ui.route = 'dodo'; ui.modal = null; render(); }); },
    dodoAgain: () => A.dodo()
  });
  NAV_P.splice(0, NAV_P.length, ['p-menu', 'Accueil', I.home], ['p-valider', 'Valider', I.check], ['p-missions', 'Missions', I.list], ['p-demandes', 'Demandes', I.chat], ['p-meteo', 'Météo', I.cloud]);
  const _nav = window.currentNav;
  window.currentNav = function () {
    if (ui.mode === 'parent') {
      const r = ui.route;
      if (r === 'p-edit-mission') return 'p-missions';
      if (r === 'p-reponse') return 'p-demandes';
      if (r === 'p-info') return 'p-meteo';
      return ['p-valider', 'p-missions', 'p-demandes', 'p-meteo'].includes(r) ? r : 'p-menu';
    }
    return _nav();
  };
  const _screen = window.screen;
  window.screen = function () {
    if (ui.mode === 'child' && ui.route === 'dodo') return dodoView();
    if (ui.mode !== 'parent') return _screen();
    if (ui.route === 'p-plus') ui.route = 'p-menu';
    const r = ui.route;
    if (r === 'p-famille') return _screen();
    if (!ui.fam || !ui.fam.enfants.length) return _screen();
    const own = { 'p-menu': pMenu, 'p-info': pInfo, 'p-recompenses': pRecompenses, 'p-meteo': pMeteoParent };
    if (own[r]) return kidBar() + (r === 'p-menu' ? '' : notifBar(false)) + own[r]();
    return notifBar(false) + _screen();
  };
  const _render = window.render;
  window.render = function () {
    if (ui.mode === 'parent') { if (!ui._landed) { ui._landed = true; if (ui.route === 'p-valider') ui.route = 'p-menu'; } } else ui._landed = false;
    try { purge(); } catch (e) { /* données pas prêtes */ }
    _render();
    try {
      const c = ui.mode === 'parent' ? notifs().length : 0;
      document.title = (c ? '(' + c + ') ' : '') + 'Mon jardin';
      if (navigator.setAppBadge) { if (c) navigator.setAppBadge(c); else navigator.clearAppBadge(); }
    } catch (e) { /* badge indisponible */ }
  };
  if (ui.mode === 'child' || ui.mode === 'parent') render();
})();
