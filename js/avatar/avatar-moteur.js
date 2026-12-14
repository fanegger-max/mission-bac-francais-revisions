/* AVATAR-07 — raccordement de l'avatar et des badges (AVATAR-03/04 validés) au moteur de révision.
   Aucun nouveau stockage : l'avatar et les badges obtenus voyagent dans l'état du moteur
   (clé mission-bac-francais-revisions-v1), déjà enregistré par PERSIST pour le compte.
   - snapshot()   → { avatar, badges } ajoutés à l'état ;
   - load(saved)  → lecture tolérante : une donnée inconnue ou abîmée est ignorée, jamais bloquante ;
   - refresh()    → calcule les indicateurs à partir des données existantes et ajoute les badges obtenus
                    (un badge obtenu n'est jamais retiré) ;
   - card(parent) → carte « Mon avatar » du tableau de bord et éditeur en fenêtre.
   Si ce fichier n'est pas chargé, le moteur fonctionne exactement comme avant. */
(function (root) {
  'use strict';
  const A = root.MBFAvatar, R = root.MBFRecompenses;
  if (!A || !A.catalogue || !A.createEditor || !R) return;
  const K = A.catalogue;
  const POESIE = ['la-versification', 'le-sonnet', 'les-figures-de-style'];
  const LEX_CATS = ['formation', 'relations-sens', 'relations-forme', 'sens-interpretation'];
  const LEX_LEVELS = ['guided', 'intermediate', 'autonomous'];
  const NEW_IDS = new Set(R.BADGES.filter((b) => !b.existant).map((b) => b.id));
  const LV = { bronze: 'Bronze', argent: 'Argent', or: 'Or', platine: 'Platine' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function init(ctx) {
    let avatar = null, rawAvatar = null;
    const badges = new Set();
    let last = {};

    const trophies = () => ctx.earned();
    const allEarned = () => new Set([...badges, ...[...trophies()].filter((id) => R.EXISTANTS[id])]);
    const unlocked = () => R.avatarKeys(allEarned());
    const settle = () => { avatar = rawAvatar === null ? null : K.validate(rawAvatar, unlocked()); };

    function indicators() {
      const mods = ctx.modules(), history = ctx.history(), testDays = ctx.testDays(), finished = ctx.finishedEver();
      const byId = new Map(mods.map((m) => [m.id, m]));
      const mastered = (m) => { const pool = ctx.eligible(m); return pool.length > 0 && pool.every((q) => history.get(q.id)?.lastCorrect === true) && ctx.masteryDays(m) >= 2; };
      const masteredList = mods.filter(mastered);
      const daysOf = (m) => { const d = new Set(testDays.get(m.id)?.days || []); for (const q of m.questions) { const h = history.get(q.id); if (h && Number.isInteger(h.day)) d.add(h.day); } return [...d]; };
      const allDays = new Set();
      for (const h of history.values()) if (Number.isInteger(h.day)) allDays.add(h.day);
      for (const r of testDays.values()) for (const d of r.days || []) allDays.add(d);
      const sorted = [...allDays].sort((a, b) => a - b);
      let retours = 0; for (let i = 1; i < sorted.length; i++) if (sorted[i] - sorted[i - 1] >= 14) retours++;
      const completed = ctx.completed();
      const lex = ctx.lexique() || {}; const lexDone = lex.completed && typeof lex.completed === 'object' ? Object.keys(lex.completed) : [];
      const ex = root.MBFExercices || {};
      const poesieEx = ex.summaryFor ? ex.summaryFor(POESIE) : null;
      let perfect = 0; for (const a of ctx.assessments().values()) if (a && a.items && a.index >= a.items.length && a.answers && a.answers.length === a.items.length && a.answers.every((x) => x.correct)) perfect++;
      return {
        notionsTerminees: finished.size,
        miniTestsParfaits: perfect,
        notionsMaitrisees: masteredList.length,
        maitriseDurable: masteredList.filter((m) => { const d = daysOf(m); return d.length >= 2 && Math.max(...d) - Math.min(...d) >= 30; }).length,
        grammaireMaitrisees: masteredList.filter((m) => m.category === 'Grammaire').length,
        poesieMaitrisees: masteredList.filter((m) => POESIE.includes(m.id)).length,
        seriesVersification: poesieEx ? poesieEx.done : 0,
        exercicesVersification: poesieEx ? (poesieEx.exercisesDone || 0) : 0,
        seriesExercices: ex.summaryAll ? (ex.summaryAll()?.done || 0) : 0,
        questionsCorrigees: [...history.values()].filter((h) => h.lastCorrect && h.attempts > h.correct).length,
        rappelsEspaces: 0,
        joursActifs: allDays.size,
        retours,
        lexiqueEntrainements: lexDone.length,
        lexiqueCorriges: 0,
        lexiqueCategorieComplete: LEX_CATS.filter((c) => LEX_LEVELS.every((l) => lexDone.includes(c + '-' + l))).length,
        methodesTerminees: [...finished].filter((id) => byId.get(id)?.category === 'Méthodes').length,
        oeuvresTravaillees: mods.filter((m) => m.category === 'Œuvres au programme' && [...completed].some((k) => String(k).startsWith(m.id + '|'))).length,
        oral: 0,
        phrases: 0,
      };
    }
    const available = (b) => { const i = R.INDICATEURS.find((x) => x.id === b.ind); return !!i && i.calculable !== false; };

    function refresh() {
      last = indicators();
      const fresh = R.BADGES.filter((b) => !b.existant && available(b) && !badges.has(b.id) && (last[b.ind] || 0) >= b.seuil);
      for (const b of fresh) badges.add(b.id);
      settle();
      if (fresh.length) ctx.notice('Nouveau badge : ' + fresh.map((b) => b.label).join(' · ') + (fresh.some((b) => b.avatar) ? ' — un élément de garde-robe t\'attend.' : ''));
      return fresh;
    }
    function load(saved) {
      badges.clear();
      if (saved && Array.isArray(saved.badges)) for (const id of saved.badges) if (NEW_IDS.has(id)) badges.add(id);
      rawAvatar = saved && saved.avatar && typeof saved.avatar === 'object' && !Array.isArray(saved.avatar) ? saved.avatar : null;
      settle(); paintAll('');
    }
    // Réinitialisation demandée par l'élève : les badges suivent les trophées ; l'avatar choisi est conservé
    // (ce n'est pas une progression), ramené aux éléments de base s'il portait une récompense.
    function reset() { badges.clear(); settle(); rawAvatar = avatar; paintAll(''); }

    // AVATAR-08 : chaque affichage de l'avatar (bandeau du compte, accueil, tableau de bord) s'inscrit ici et se
    // redessine dès que l'avatar change, sans rechargement ni reconnexion.
    const painters = new Set();
    function paintAll(msg) { for (const p of [...painters]) p(msg); }
    const headSVG = () => A.render(avatar, { view: 'tete', small: true, label: 'Mon avatar : ' + A.describe(avatar) });
    const acc = root.MBFAccount && root.MBFAccount.avatar && root.MBFAccount.ready ? root.MBFAccount : null;
    if (acc) {
      painters.add(() => acc.avatar.show(avatar ? headSVG() : null, !!avatar));
      acc.avatar.onOpen((e) => openEditor(e, (m) => paintAll(m)));
      // Depuis une page annexe, l'avatar du bandeau mène ici avec #mon-avatar : le créateur s'ouvre directement.
      acc.ready.then(() => {
        paintAll('');
        if (location.hash === '#mon-avatar') {
          history.replaceState(null, '', location.href.split('#')[0]);
          openEditor({ currentTarget: acc.avatar.element }, (m) => paintAll(m));
        }
      });
    }
    // Pas de doublon : tant que le grand avatar du tableau de bord est à l'écran, celui du bandeau s'efface.
    let cardWatch = null;
    function watchCard(box) {
      if (!acc || !('IntersectionObserver' in root)) return;
      if (cardWatch) cardWatch.disconnect();
      cardWatch = new IntersectionObserver((list) => { for (const e of list) acc.avatar.conceal(e.isIntersecting && box.isConnected); });
      cardWatch.observe(box.querySelector('.mbf-avatar-pic') || box);
    }
    if (acc) document.addEventListener('click', () => requestAnimationFrame(() => {
      const pic = document.querySelector('.mbf-avatar-card .mbf-avatar-pic');
      if (!pic || !pic.offsetParent) acc.avatar.conceal(false);
    }), true);
    const snapshot = () => ({ ...(avatar ? { avatar } : {}), badges: [...badges] });

    function explain(key) { const b = R.BADGES.find((x) => x.avatar === key); return b ? `badge « ${b.label} » (${R.FAMILLES.find((f) => f.id === b.famille).label}, ${LV[b.niveau].toLowerCase()}) : ${b.condition}` + (available(b) ? '' : ' Ce badge sera disponible quand cette activité sera dans le site.') : null; }

    let editor = null, opener = null, overlay = null;
    function closeEditor() { if (editor) editor.destroy(); editor = null; if (overlay) overlay.remove(); overlay = null; document.body.style.overflow = ''; if (opener && opener.isConnected) opener.focus(); }
    function openEditor(ev, rerender) {
      opener = ev && ev.currentTarget;
      overlay = document.createElement('div'); overlay.className = 'mbf-avatar-overlay';
      overlay.innerHTML = '<div class="mbf-avatar-dialog" role="dialog" aria-modal="true" aria-label="Mon avatar"><div class="mbf-avatar-host"></div></div>';
      document.body.append(overlay); document.body.style.overflow = 'hidden';
      const host = overlay.querySelector('.mbf-avatar-host');
      editor = A.createEditor(host, {
        value: avatar, unlocked: unlocked(), alias: knownAlias, note: '', explain,
        onSave: (v) => { rawAvatar = v; settle(); ctx.save(); closeEditor(); rerender('Avatar enregistré.'); },
        onCancel: () => closeEditor(),
        onRemove: () => { rawAvatar = null; settle(); ctx.save(); closeEditor(); rerender('Avatar retiré. Ta garde-robe et tes badges sont conservés.'); },
      });
      overlay.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); const c = host.querySelector('[data-act=cancel]'); if (c) c.click(); }
        if (e.key === 'Tab') { const f = [...overlay.querySelectorAll('button:not([disabled]),input,[tabindex="0"]')].filter((x) => x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
      });
      const first = host.querySelector('[role=tab][aria-selected=true]'); if (first) first.focus();
    }

    function card(parent) {
      const box = document.createElement('section'); box.className = 'mbf-avatar-card'; box.setAttribute('aria-labelledby', 'mbf-avatar-title');
      parent.append(box);
      const paint = (msg) => {
        if (painted && !box.isConnected) { painters.delete(paint); return; }
        const all = allEarned(), got = R.BADGES.filter((b) => all.has(b.id)).length, items = unlocked().length;
        // AVATAR-08 : grand format en buste, pour voir la tenue et les accessoires débloqués.
        const pic = avatar ? A.render(avatar, { view: 'buste', label: 'Mon avatar : ' + A.describe(avatar) }) : A.placeholder(knownAlias, 'Pas encore d\'avatar');
        const open = box.querySelector('.mbf-avatar-badges') && box.querySelector('.mbf-avatar-badges').open;
        const fam = R.FAMILLES.map((f) => {
          const list = R.BADGES.filter((b) => b.famille === f.id);
          return `<li><strong>${esc(f.label)}</strong> : ${list.map((b) => { const ok = all.has(b.id); const st = ok ? 'obtenu' : !b.existant && !available(b) ? 'bientôt disponible' : b.existant ? 'à obtenir' : `${Math.min(last[b.ind] || 0, b.seuil)} sur ${b.seuil}`; return `<span class="mbf-badge${ok ? ' is-earned' : ''}" title="${esc(b.condition)}">${esc(b.label)} <small>(${LV[b.niveau]}, ${st})</small></span>`; }).join(' ')}</li>`;
        }).join('');
        box.innerHTML = `<div class="mbf-avatar-head"><span class="mbf-avatar-pic">${pic}</span><div><h4 id="mbf-avatar-title">Mon avatar <small>(facultatif)</small></h4><p>Badges obtenus : <strong>${got}</strong> sur ${R.BADGES.length} · Garde-robe : <strong>${items}</strong> récompense${items > 1 ? 's' : ''} sur ${K.rewards().length}</p></div><button type="button" class="mbf-avatar-edit">${avatar ? 'Modifier mon avatar' : 'Créer mon avatar'}</button></div><details class="mbf-avatar-badges"><summary>Mes badges par famille</summary><p>Un badge obtenu reste à toi, même après une pause. Rien ne s'achète et aucun badge ne donne d'avantage dans les révisions.</p><ul>${fam}</ul></details><p class="mbf-avatar-status" role="status">${msg ? esc(msg) : ''}</p>`;
        if (open) box.querySelector('.mbf-avatar-badges').open = true;
        box.classList.toggle('has-avatar', !!avatar);
        box.querySelector('.mbf-avatar-edit').addEventListener('click', (e) => openEditor(e, (m) => { paintAll(m); const b = box.querySelector('.mbf-avatar-edit'); if (b) b.focus(); }));
        watchCard(box); painted = true;
      };
      let painted = false;
      painters.add(paint);
      paint('');
      return box;
    }
    // Accès rapide de l'accueil (correction AVATAR-07), sous « Bonjour … ! ». AVATAR-08 : l'avatar est désormais
    // dans le bandeau du compte (cliquable) ; l'accueil ne le répète pas et propose seulement « Créer mon avatar »
    // tant que l'élève n'en a pas, y compris pour un compte créé avant AVATAR-07.
    let knownAlias = '';
    function access(parent, alias) {
      if (alias) knownAlias = alias;
      const box = document.createElement('div'); box.className = 'mbf-avatar-access';
      parent.append(box);
      const paint = (msg) => {
        if (painted && !box.isConnected) { painters.delete(paint); return; }
        const pic = acc ? '' : `<span class="mbf-avatar-pic">${avatar ? headSVG() : A.placeholder(knownAlias, 'Pas encore d\'avatar')}</span>`;
        const button = acc && avatar ? '' : `<button type="button" class="mbf-avatar-edit mbf-avatar-access-edit">${avatar ? 'Modifier mon avatar' : 'Créer mon avatar'}</button><span class="mbf-avatar-access-note">${avatar ? '' : 'facultatif'}</span>`;
        box.innerHTML = pic + button + `<span class="mbf-avatar-status" role="status">${msg ? esc(msg) : ''}</span>`;
        box.hidden = !pic && !button && !msg;
        const b = box.querySelector('.mbf-avatar-edit');
        if (b) b.addEventListener('click', (e) => openEditor(e, (m) => { paintAll(m); const n = box.querySelector('.mbf-avatar-edit') || (acc && acc.avatar.element); if (n) n.focus(); }));
        painted = true;
      };
      let painted = false;
      painters.add(paint);
      paint('');
      return box;
    }
    return { snapshot, load, refresh, reset, card, access, indicators: () => ({ ...last }), get avatar() { return avatar; }, get badges() { return [...badges]; } };
  }
  root.MBFAvatarMoteur = { init };
})(window);
