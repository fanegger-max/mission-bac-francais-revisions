/* AVATAR-02 — composant intégrable de personnalisation de l'avatar.
   const ed = MBFAvatar.createEditor(host, { value, unlocked, alias, onSave, onCancel, onRemove });
   - value    : avatar actuel (objet mbf-avatar/1) ou null (pas d'avatar : il est facultatif) ;
   - unlocked : clés « catégorie:option » des récompenses obtenues (fournies par l'hôte, calculées plus tard en AVATAR-04) ;
   - onSave(avatar), onCancel(), onRemove() : l'hôte décide de l'enregistrement (PERSIST, plus tard). Le composant n'enregistre rien. */
(function (root) {
  'use strict';
  const A = root.MBFAvatar, K = A.catalogue;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NONE = /^aucun/;
  const P_NONE = { facial: 0.6, glasses: 0.5, headwear: 0.8, accTete: 0.7, accOreilles: 0.5, accBuste: 0.6, details: 0.5 };
  const PROVISOIRE_DEFAUT = 'Intitulés, familles et conditions provisoires : ils seront validés en AVATAR-03 et AVATAR-04.';

  function createEditor(host, cfg = {}) {
    const unlocked = new Set(cfg.unlocked || []);
    // AVATAR-07 : l'hôte peut fournir la note de la garde-robe et la condition exacte de chaque récompense.
    const PROVISOIRE = cfg.note === undefined ? PROVISOIRE_DEFAUT : cfg.note;
    const initial = K.validate(cfg.value, unlocked);
    let st = { ...(initial || K.DEFAULT) }, tab = 'visage', showLocked = true, pending = null;
    const id = 'mbfa' + Math.random().toString(36).slice(2, 8);
    const has = (c, x) => !x.unlock || unlocked.has(K.key(c.id, x.id));
    const dirty = () => !initial || K.CATEGORIES.some((c) => st[c.id] !== initial[c.id]);
    host.innerHTML = `<div class="mbfa" id="${id}">
  <section class="mbfa-stage" aria-label="Aperçu de ton avatar">
    <div class="mbfa-portrait"></div>
    <div class="mbfa-stage-side">
      <p class="mbfa-desc"></p>
      <div class="mbfa-sizes" aria-label="Ton avatar en petit"></div>
      <div class="mbfa-row"><button type="button" class="mbfa-btn" data-act="random">Surprends-moi</button><button type="button" class="mbfa-btn" data-act="revert">Revenir à mon avatar</button></div>
    </div>
  </section>
  <section class="mbfa-main">
    <div class="mbfa-tabs" role="tablist" aria-label="Catégories"></div>
    <div class="mbfa-panel" role="tabpanel" tabindex="0"></div>
  </section>
  <div class="mbfa-actions">
    <p class="mbfa-status" role="status" aria-live="polite"></p>
    <div class="mbfa-confirm" hidden><span>Abandonner tes changements ?</span><button type="button" class="mbfa-btn" data-act="confirm-yes">Oui, abandonner</button><button type="button" class="mbfa-btn" data-act="confirm-no">Continuer</button></div>
    <div class="mbfa-row mbfa-end">${initial ? '<button type="button" class="mbfa-btn mbfa-quiet" data-act="remove">Ne plus afficher d\'avatar</button>' : ''}<button type="button" class="mbfa-btn" data-act="cancel">Annuler</button><button type="button" class="mbfa-btn mbfa-primary" data-act="save">Enregistrer mon avatar</button></div>
  </div>
</div>`;
    const root$ = host.querySelector('#' + id), $ = (s) => root$.querySelector(s);
    const say = (m) => { $('.mbfa-status').textContent = m; };

    function paintStage() {
      $('.mbfa-portrait').innerHTML = A.render(st, { view: 'portrait' });
      $('.mbfa-desc').textContent = A.describe(st);
      $('.mbfa-sizes').innerHTML = [['tete', 32, 'Bandeau du compte'], ['tete', 56, 'Tableau de bord'], ['buste', 88, 'Carte de profil']].map(([v, s, l]) => `<figure><span class="mbfa-pic" style="width:${s}px;height:${s}px">${A.render(st, { view: v, small: s < 64, label: '' })}</span><figcaption>${l}</figcaption></figure>`).join('');
      $('[data-act=save]').disabled = !dirty();
    }
    function paintTabs() {
      const tabs = [...K.GROUPS, ['garde-robe', 'Ma garde-robe']];
      $('.mbfa-tabs').innerHTML = tabs.map(([g, l]) => `<button type="button" role="tab" class="mbfa-tab" id="${id}-t-${g}" data-tab="${g}" aria-selected="${g === tab}" tabindex="${g === tab ? 0 : -1}">${l}</button>`).join('');
      $('.mbfa-panel').setAttribute('aria-labelledby', `${id}-t-${tab}`);
    }
    const thumb = (c, x, locked) => {
      const pv = { ...st, [c.id]: x.id }; if (c.id === 'hair' && pv.headwear === 'foulard') pv.headwear = 'aucun';
      const lvl = x.unlock ? K.NIVEAUX[x.unlock.niveau] : null;
      const tag = x.unlock ? (locked ? `<span class="mbfa-lvl">${esc(K.FAMILLES[x.unlock.famille])} · ${lvl.label}</span>` : '<span class="mbfa-got">Obtenu</span>') : '';
      const aria = x.unlock ? ` aria-label="${esc(x.label + (locked ? ' — à débloquer, ' + K.FAMILLES[x.unlock.famille] + ', ' + lvl.label : ' — obtenu'))}"` : '';
      return `<button type="button" class="mbfa-opt${locked ? ' is-locked' : ''}" data-cat="${c.id}" data-opt="${x.id}" aria-pressed="${st[c.id] === x.id}"${locked ? ' aria-disabled="true"' : ''}${aria}>${A.render(pv, { view: c.thumb, label: '' })}<span>${esc(x.label)}</span>${tag}${x.unlock ? `<i class="mbfa-mark" style="background:${lvl.c}" aria-hidden="true">${locked ? '🔒' : '★'}</i>` : ''}</button>`;
    };
    function paintPanel() {
      const p = $('.mbfa-panel');
      if (tab === 'garde-robe') { p.innerHTML = wardrobe(); return; }
      p.innerHTML = K.CATEGORIES.filter((c) => c.group === tab).map((c) => {
        if (c.color) return `<fieldset><legend>${esc(c.label)}</legend><div class="mbfa-swatches">${c.options.map((x) => `<button type="button" class="mbfa-sw" style="background:${x.c}" data-cat="${c.id}" data-opt="${x.id}" aria-pressed="${st[c.id] === x.id}" aria-label="${esc(x.label)}" title="${esc(x.label)}"></button>`).join('')}</div><p class="mbfa-swname">Choix : ${esc(K.option(c.id, st[c.id]).label)}</p></fieldset>`;
        const opts = c.options.filter((x) => has(c, x) || showLocked);
        return `<fieldset><legend>${esc(c.label)}</legend><div class="mbfa-opts">${opts.map((x) => thumb(c, x, !has(c, x))).join('')}</div></fieldset>`;
      }).join('') + (K.CATEGORIES.some((c) => c.group === tab && c.wardrobe) ? `<label class="mbfa-check"><input type="checkbox" data-act="locked"${showLocked ? ' checked' : ''}> Montrer aussi les éléments à débloquer</label>` : '');
    }
    function wardrobe() {
      const all = K.rewards(), got = all.filter((r) => unlocked.has(r.key)).length;
      let h = `<div class="mbfa-wardrobe-intro"><p><strong>Ta garde-robe.</strong> Les tenues, accessoires et décors de base sont à toi dès le départ. D'autres s'obtiennent par tes réussites : ils restent à toi pour toujours, même si tu fais une pause. Rien ne s'achète et aucun élément ne donne d'avantage dans tes révisions.</p><p class="mbfa-count">Récompenses obtenues : <strong>${got}</strong> sur ${all.length}</p>${PROVISOIRE ? `<p class="mbfa-note">${PROVISOIRE}</p>` : ''}</div>`;
      for (const c of K.CATEGORIES.filter((k) => k.wardrobe)) {
        const mine = c.options.filter((x) => has(c, x)), todo = c.options.filter((x) => !has(c, x));
        h += `<section class="mbfa-shelf"><h3>${esc(c.wardrobe)}</h3><p class="mbfa-sub">Disponibles (${mine.length})</p><div class="mbfa-opts">${mine.map((x) => thumb(c, x, false)).join('')}</div>`;
        if (todo.length) h += `<p class="mbfa-sub">À débloquer (${todo.length})</p><div class="mbfa-opts">${todo.map((x) => thumb(c, x, true)).join('')}</div>`;
        h += '</section>';
      }
      return h;
    }
    function paint(focusSel) { paintStage(); paintTabs(); paintPanel(); if (focusSel) { const f = root$.querySelector(focusSel); if (f) f.focus(); } }
    function choose(catId, optId) {
      const c = K.CAT[catId], x = K.option(catId, optId); if (!c || !x) return;
      if (!has(c, x)) { const l = K.NIVEAUX[x.unlock.niveau].label.toLowerCase(); const why = cfg.explain && cfg.explain(K.key(c.id, x.id)); say(why ? `« ${x.label} » : ${why}` : `« ${x.label} » s'obtiendra par une réussite en ${K.FAMILLES[x.unlock.famille]} (niveau ${l}). ${PROVISOIRE}`); return; }
      st[catId] = optId; say(''); paint(`[data-cat="${catId}"][data-opt="${optId}"]`);
    }
    function randomize() {
      const s = { schema: 'mbf-avatar/1' };
      for (const c of K.CATEGORIES) { const pool = c.options.filter((x) => has(c, x)), none = pool.find((x) => NONE.test(x.id)); s[c.id] = none && P_NONE[c.id] && Math.random() < P_NONE[c.id] ? none.id : pool[Math.floor(Math.random() * pool.length)].id; }
      st = s; say('Nouvel avatar proposé : tu peux l\'enregistrer ou continuer à le modifier.'); paint();
    }
    root$.addEventListener('click', (e) => {
      const b = e.target.closest('button,input'); if (!b || !root$.contains(b)) return;
      if (b.dataset.cat) return choose(b.dataset.cat, b.dataset.opt);
      if (b.dataset.tab) { tab = b.dataset.tab; say(''); paintTabs(); paintPanel(); $(`[data-tab="${tab}"]`).focus(); return; }
      switch (b.dataset.act) {
        case 'random': return randomize();
        case 'revert': st = { ...(initial || K.DEFAULT) }; say(initial ? 'Ton avatar enregistré est revenu.' : 'Avatar de départ.'); return paint();
        case 'locked': showLocked = b.checked; return paintPanel();
        case 'save': { const v = K.validate(st, unlocked); if (cfg.onSave) cfg.onSave(v); return; }
        case 'cancel': if (dirty() && initial) { pending = 'cancel'; $('.mbfa-confirm').hidden = false; $('[data-act=confirm-yes]').focus(); return; } return cfg.onCancel && cfg.onCancel();
        case 'remove': pending = 'remove'; $('.mbfa-confirm span').textContent = 'Ne plus afficher d\'avatar ? Ta garde-robe et tes récompenses sont conservées.'; $('.mbfa-confirm').hidden = false; $('[data-act=confirm-yes]').focus(); return;
        case 'confirm-yes': $('.mbfa-confirm').hidden = true; if (pending === 'remove') return cfg.onRemove && cfg.onRemove(); return cfg.onCancel && cfg.onCancel();
        case 'confirm-no': pending = null; $('.mbfa-confirm').hidden = true; $('.mbfa-confirm span').textContent = 'Abandonner tes changements ?'; return;
      }
    });
    root$.addEventListener('keydown', (e) => {
      const t = e.target; if (!t.dataset || !t.dataset.tab) return;
      const list = [...K.GROUPS.map((g) => g[0]), 'garde-robe'], i = list.indexOf(tab);
      const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'Home' ? -i : e.key === 'End' ? list.length - 1 - i : 0; if (!n) return;
      e.preventDefault(); tab = list[(i + n + list.length) % list.length]; paintTabs(); paintPanel(); $(`[data-tab="${tab}"]`).focus();
    });
    paint();
    return {
      getValue: () => K.validate(st, unlocked),
      isDirty: dirty,
      setUnlocked: (keys) => { unlocked.clear(); for (const k of keys || []) unlocked.add(k); st = K.validate(st, unlocked); paint(); },
      openTab: (g) => { tab = g; paint(); },
      destroy: () => { host.innerHTML = ''; },
    };
  }
  A.createEditor = createEditor;
})(window);
