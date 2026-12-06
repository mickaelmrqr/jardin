// Connexion mémorisée + biométrie, temps d'écran en plus dans les réponses aux demandes
(function () {
  'use strict';
  const b64 = buf => btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const bioOK = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && window.isSecureContext);
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));

  // ---------- demandes : temps d'écran en plus ----------
  const BONUS = [['0', 'Aucun'], ['10', '+10 min'], ['15', '+15 min'], ['30', '+30 min'], ['60', '+1 h']];
  const _rf = window.replyForm;
  window.replyForm = function () {
    let h = _rf();
    const f = ui.form || {}, cur = String(f.bonus || '0');
    const sec = `<h2 class="lab">Temps d'écran en plus</h2><p class="small" style="margin-bottom:6px">Compte seulement si ta réponse est « Oui ».</p><div class="wrap">${BONUS.map(b => chip(b[1], cur === b[0], 'fSet', `data-k="bonus" data-v="${b[0]}"`)).join('')}</div>`;
    return h.replace('<button class="btn block" style="margin-top:16px" data-a="sendReply">', sec + '<button class="btn block" style="margin-top:16px" data-a="sendReply">');
  };
  const _reply = A.reply, _send = A.sendReply;
  A.reply = d => { _reply(d); const r = S.requests.find(x => x.id === d.id); if (r && ui.form) { ui.form.bonus = String(r.bonus || 0); render(); } };
  A.sendReply = () => {
    const f = ui.form, id = ui.reqId, b = f ? Number(f.bonus) || 0 : 0;
    _send();
    const r = S.requests.find(x => x.id === id);
    if (r && r.st && r.st !== 'pending') { r.bonus = r.st === 'oui' && b > 0 ? b : 0; save(); if (r.bonus) toast('Réponse envoyée, +' + r.bonus + ' min d\'écran'); }
  };
  const _cd = window.childDemandes;
  window.childDemandes = function () {
    let h = _cd();
    S.requests.forEach(r => { if (r.st === 'oui' && r.bonus) h = h.replace('>' + esc(r.txt) + '</p>', '>' + esc(r.txt) + '<br><span style="font-size:14px;color:var(--pink)">+' + r.bonus + ' min d\'écran en plus</span></p>'); });
    return h;
  };

  // ---------- biométrie (verrou local de l'appareil) ----------
  Object.assign(A, {
    bioSetup: async () => {
      try {
        const cred = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'Mon jardin' }, user: { id: rnd(16), name: (AUTH.adult && AUTH.adult.email) || 'parent', displayName: 'Parent' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none' } });
        AUTH.bio = b64(cred.rawId); saveAuth(); toast('Biométrie activée sur cet appareil'); render();
      } catch (e) { toast('La biométrie n\'a pas été activée'); }
    },
    bioOff: () => { delete AUTH.bio; AUTH.bioNo = true; saveAuth(); toast('Biométrie désactivée'); render(); },
    bioUnlock: async () => {
      if (!AUTH.bio) return;
      try {
        await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: unb64(AUTH.bio) }], userVerification: 'required', timeout: 60000 } });
      } catch (e) { ui.au.err = 'Biométrie annulée. Tu peux utiliser le mot de passe.'; render(); return; }
      try {
        const r = await adultCall('me');
        enterParent(Object.assign({ email: AUTH.adult.email }, r));
      } catch (e) {
        if (e.code === 'auth') { AUTH.adult = null; delete AUTH.bio; saveAuth(); ui.au = { step: 'google', err: 'Session expirée, reconnecte-toi avec Google.' }; } else ui.au.err = e.message;
        render();
      }
    }
  });

  const _screen = window.screen;
  window.screen = function () {
    let h = _screen();
    if (ui.mode === 'parent' && ui.route === 'p-famille' && bioOK()) {
      const btn = AUTH.bio ? '<button class="btn soft block" data-a="bioOff">Désactiver la biométrie sur cet appareil</button>' : '<button class="btn soft block" data-a="bioSetup">Activer Face ID / empreinte sur cet appareil</button>';
      h = h.replace('<button class="btn line block" data-a="adultOut">', btn + '<button class="btn line block" data-a="adultOut">');
    }
    return h;
  };

  const _render = window.render;
  window.render = function () {
    _render();
    try {
      if (ui.mode === 'adult' && ui.au && ui.au.step === 'pw' && AUTH.bio && bioOK()) {
        const v = document.querySelector('[data-a=adultPw]');
        if (v && !document.querySelector('[data-a=bioUnlock]')) v.insertAdjacentHTML('beforebegin', '<button class="btn pink block" data-a="bioUnlock">Utiliser Face ID / l\'empreinte</button>');
        if (!ui._bioAuto && !ui.au.err) { ui._bioAuto = true; setTimeout(() => A.bioUnlock(), 250); }
      } else if (ui.mode !== 'adult') ui._bioAuto = false;
      if (ui.mode === 'parent' && AUTH.adult && !AUTH.bio && !AUTH.bioNo && bioOK() && !ui._bioAsk) {
        ui._bioAsk = true;
        PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(ok => {
          if (ok && ui.mode === 'parent' && !ui.modal) { AUTH.bioNo = true; saveAuth(); ui.modal = { type: 'confirm', title: 'Activer la biométrie ?', text: 'La prochaine fois, Face ID ou l\'empreinte remplacera le mot de passe famille sur cet appareil.', cb: () => A.bioSetup() }; render(); }
        }).catch(() => { });
      }
    } catch (e) { /* ignoré */ }
  };

  // ---------- démarrage : on reste connecté ----------
  if (ui.mode === 'welcome') {
    if (AUTH.child) { ui.mode = 'child'; ui.route = 'home'; loadChild(AUTH.child.cid, AUTH.child.prenom); render(); syncNow(true); }
    else if (AUTH.adult) { ui.mode = 'adult'; ui.au = { step: 'pw' }; render(); }
  }
})();
