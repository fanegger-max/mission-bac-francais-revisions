// ERGO-02B — Interactive exercises attached to the notions, in "Je m'entraîne".
// The publication (data/exercices-interactifs.json) is built from the declarations of the resources
// repository: any number of exercises per notion, any number of series per exercise, one exercise
// attached to several notions without duplicating its source. Each series runs its validated HTML
// unchanged, in a sandboxed frame without same-origin rights; the frame talks to the engine through a
// private MessageChannel only, and every message must carry the series identity and the mount nonce.
// Laboratory previews (statut "apercu") are shown on laboratory hosts only and are never recorded.
(function () {
  "use strict";
  const PROTOCOL = "mbf-exercice/1";
  const LEVELS = { bleue: ["Série bleue", 1], verte: ["Série verte", 2], violette: ["Série violette", 3] };
  const LAB = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) || /\.(local|test)$/.test(location.hostname);
  let data = null;
  const valid = d => d && d.schema === "mbf-exercices-publication-v1" && Array.isArray(d.exercices) && d.sources && typeof d.sources === "object";
  const ready = fetch("./data/exercices-interactifs.json", { cache: "no-cache" })
    .then(r => (r.ok ? r.json() : null)).then(d => { data = valid(d) ? d : null; }).catch(() => { data = null; });
  const visible = x => x && (x.statut === "publie" || (x.statut === "apercu" && LAB)) && Array.isArray(x.series) && x.series.length;
  const attachedTo = moduleId => (data ? data.exercices.filter(x => visible(x) && Array.isArray(x.rattachements) && x.rattachements.includes(moduleId)) : []);

  // Progress of a published exercise: one PERSIST key per exercise and version (domain "exercises").
  const store = window.MBFAccount ? window.MBFAccount.localState : (() => { try { return window.localStorage; } catch { return null; } })();
  const memory = new Map();
  const keyOf = x => "mbf-exercice-" + x.id.toLowerCase() + "-v" + x.version;
  function progressOf(x) {
    if (memory.has(keyOf(x))) return memory.get(keyOf(x));
    let saved = null;
    if (x.statut === "publie" && store) { try { saved = JSON.parse(store.getItem(keyOf(x)) || "null"); } catch { saved = null; } }
    const p = saved && saved.schema === 1 && saved.series && typeof saved.series === "object" ? saved : { schema: 1, series: {} };
    memory.set(keyOf(x), p); return p;
  }
  function keep(x) {
    if (x.statut !== "publie" || !store) return;
    try { store.setItem(keyOf(x), JSON.stringify(memory.get(keyOf(x)))); } catch { /* the account bar reports saving problems */ }
  }
  const ratio = r => (r && r.maximum ? r.points / r.maximum : -1);
  function statusText(x, s) {
    const r = progressOf(x).series[s.id];
    if (!r) return "À faire";
    if (!r.dernier) return "En cours";
    return "Dernier " + r.dernier.points + "/" + r.dernier.maximum + " · meilleur " + r.meilleur.points + "/" + r.meilleur.maximum;
  }

  // Script added after the validated HTML: the frame-side end of the protocol, then the declared adapter.
  const SHIM = "(" + function (P) {
    var port = null, id = null;
    addEventListener("message", function (e) {
      var d = e.data;
      if (e.source !== parent || port || !d || d.protocol !== P || d.type !== "init" || !e.ports || !e.ports[0]) return;
      port = e.ports[0]; id = { nonce: d.nonce, exercice: d.exercice, version: d.version, serie: d.serie, maximum: d.maximum };
    });
    function terminer(r) {
      if (!port || !r) return;
      port.postMessage({ protocol: P, type: "resultat", nonce: id.nonce, exercice: id.exercice, version: id.version, serie: id.serie, points: r.points, maximum: id.maximum });
    }
    function surveiller(condition, resultat) {
      var was = false;
      function check() { var now = false; try { now = !!condition(); } catch (e) { now = false; } if (now && !was) { var r = null; try { r = resultat(); } catch (e) { r = null; } terminer(r); } was = now; }
      ["click", "change", "keyup"].forEach(function (t) { document.addEventListener(t, function () { setTimeout(check, 0); }, true); });
    }
    window.MBFExercice = { terminer: terminer, surveiller: surveiller };
  }.toString() + ")(" + JSON.stringify(PROTOCOL) + ");";

  // ERGO-04: common look of the series, added after the validated HTML and the scripts above. Presentation only:
  // questions, hints, corrections and scoring stay in the source. Each level keeps its own colour.
  const SERIES = { bleue: ["#dce8f2", "#9fb9d0", "#294a65"], verte: ["#dfebdd", "#a9c6aa", "#345a40"], violette: ["#e8e0f2", "#bfaed6", "#594475"] };
  const LOOK = `
body{background:#fff;color:#2f4858;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
main{margin:0 auto;padding:12px;max-width:1000px}
header{background:var(--serie,#dce8f2);border-radius:20px;padding:18px 22px;color:var(--serie-encre,#294a65)}
h1{font-size:1.4rem;letter-spacing:-.012em}h2{font-size:1.1rem;margin-top:24px}
article{border-radius:16px;padding:12px 10px;margin-top:8px}
button:not(.letter):not(.gap),select{border-radius:11px;border-color:#53665f45;color:#2f4858;font-size:.94rem;min-height:44px}
button.primary{background:#405c76!important;color:#fff!important;border-color:transparent;font-weight:650}
button.active{background:var(--serie,#dce8f2);color:var(--serie-encre,#294a65);border-color:var(--serie-trait,#9fb9d0)}
.verse{background:#f5f6f2;border-radius:16px}
#feedback,#hint{border-radius:14px}
input{accent-color:#405c76}
button:focus-visible,select:focus-visible{outline:3px solid #526e80;outline-offset:3px}
@media(max-width:600px){main{padding:4px}header{padding:14px 16px}article{padding:8px 4px}h1{font-size:1.2rem}.verse{font-size:1.2rem;padding:14px}}
`;
  const look = s => { const c = SERIES[s.niveau]; return c ? "<style>:root{--serie:" + c[0] + ";--serie-trait:" + c[1] + ";--serie-encre:" + c[2] + "}" + LOOK + "</style>" : ""; };

  function frameFor(target, x, s, onResult) {
    const html = data.sources[s.source];
    if (typeof html !== "string") { const p = document.createElement("p"); p.textContent = "Cette série est momentanément indisponible."; target.append(p); return { unmount() { p.remove(); } }; }
    const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
    const channel = new MessageChannel();
    const frame = document.createElement("iframe");
    frame.className = "exo-frame"; frame.title = x.titre + " — " + (LEVELS[s.niveau] ? LEVELS[s.niveau][0] : (s.titre || s.id));
    frame.setAttribute("sandbox", "allow-scripts"); frame.setAttribute("referrerpolicy", "no-referrer");
    const close = "<\/script>";
    frame.srcdoc = html + "<script>" + SHIM + close + (x.adaptateur ? "<script>" + x.adaptateur + close : "") + look(s);
    channel.port1.onmessage = e => {
      const m = e.data;
      if (!m || m.protocol !== PROTOCOL || m.type !== "resultat" || m.nonce !== nonce || m.exercice !== x.id || m.version !== x.version || m.serie !== s.id) return;
      if (!Number.isInteger(m.points) || m.maximum !== s.maximum || m.points < 0 || m.points > s.maximum) return;
      onResult({ points: m.points, maximum: s.maximum });
    };
    frame.addEventListener("load", () => {
      frame.contentWindow.postMessage({ protocol: PROTOCOL, type: "init", nonce, exercice: x.id, version: x.version, serie: s.id, maximum: s.maximum }, "*", [channel.port2]);
    }, { once: true });
    target.append(frame);
    return { unmount() { channel.port1.onmessage = null; channel.port1.close(); frame.remove(); } };
  }

  function mount(host, moduleId) {
    ready.then(() => {
      const list = attachedTo(moduleId);
      if (!host.isConnected || !list.length) { host.remove(); return; }
      draw(host, list);
    });
  }
  function el(tag, text, parent, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (parent) parent.append(e); return e; }
  function button(text, parent, cls, action) { const b = el("button", text, parent, cls); b.type = "button"; b.addEventListener("click", action); return b; }

  function draw(host, list) {
    const hub = el("section", "", host, "exo-hub");
    hub.setAttribute("aria-label", "Exercices interactifs");
    el("h4", "Mes exercices interactifs", hub);
    const menu = el("div", "", hub, "exo-menu"), choices = el("div", "", hub, "exo-choices"), work = el("div", "", hub, "exo-work");
    const live = el("p", "", hub, "exo-live"); live.setAttribute("role", "status");
    const panels = new Map();
    let current = null;
    function show(view) { menu.hidden = view !== menu; choices.hidden = view !== choices; work.hidden = view !== work; }
    function showMenu() {
      if (list.length === 1) { showExercise(list[0]); return; }
      menu.replaceChildren();
      for (const x of list) {
        const b = button("", menu, "exo-card", () => showExercise(x));
        el("strong", x.titre, b); el("small", x.series.length + (x.series.length > 1 ? " séries" : " série") + (x.statut === "apercu" ? " · aperçu, non enregistré" : ""), b);
      }
      show(menu);
    }
    function showExercise(x) {
      current = x; choices.replaceChildren();
      if (list.length > 1) button("← Tous les exercices", choices, "exo-back", showMenu);
      el("h5", x.titre, choices);
      if (x.statut === "apercu") el("p", "Aperçu du laboratoire : exercice non homologué. Tes résultats ne sont pas enregistrés.", choices, "exo-preview-note");
      const grid = el("div", "", choices, "exo-series");
      for (const s of x.series) {
        const level = LEVELS[s.niveau];
        const b = button("", grid, "exo-serie" + (level ? " niveau-" + s.niveau : ""), () => openSeries(x, s));
        el("span", level ? level[0] : (s.titre || "Série " + (x.series.indexOf(s) + 1)), b, "exo-serie-name");
        if (level) { const st = el("span", "★".repeat(level[1]), b, "exo-stars"); st.setAttribute("aria-label", level[1] + (level[1] > 1 ? " étoiles" : " étoile")); }
        el("small", statusText(x, s), b, "exo-serie-status");
      }
      show(choices);
    }
    function openSeries(x, s) {
      const key = x.id + "|" + x.version + "|" + s.id;
      const p = progressOf(x);
      if (!p.series[s.id]) { p.series[s.id] = { tentatives: 0, dernier: null, meilleur: null }; keep(x); }
      for (const panel of panels.values()) panel.box.hidden = true;
      let panel = panels.get(key);
      if (!panel) {
        const box = el("div", "", work, "exo-panel");
        const bar = el("div", "", box, "exo-toolbar");
        button("← Quitter la série", bar, "exo-quit", () => { box.hidden = true; live.textContent = "Série mise de côté : tu peux la reprendre où tu l’avais laissée."; showExercise(x); });
        button("Recommencer la série", bar, "exo-restart", () => { panel.handle.unmount(); panel.handle = frameFor(target, x, s, r => result(x, s, r)); });
        el("span", x.titre + " · " + (LEVELS[s.niveau] ? LEVELS[s.niveau][0] : (s.titre || s.id)), bar, "exo-current");
        // ERGO-02C: lexical aid on demand during the series, outside the frame (the shared glossary).
        const lexique = el("div", "", box, "exo-lexique");
        import("./glossaire/panneau.mjs").then(m => m.installerGlossaire(lexique)).catch(() => lexique.remove());
        const target = el("div", "", box, "exo-target");
        panel = { box, handle: frameFor(target, x, s, r => result(x, s, r)) };
        panels.set(key, panel);
      }
      panel.box.hidden = false; show(work);
    }
    async function result(x, s, r) {
      const p = progressOf(x), entry = p.series[s.id] || (p.series[s.id] = { tentatives: 0, dernier: null, meilleur: null });
      entry.tentatives += 1; entry.dernier = { points: r.points, maximum: r.maximum, date: new Date().toISOString().slice(0, 10) };
      if (ratio(r) > ratio(entry.meilleur)) entry.meilleur = { points: r.points, maximum: r.maximum };
      keep(x);
      if (x.statut !== "publie") { live.textContent = "Série terminée : " + r.points + "/" + r.maximum + ". Aperçu : résultat non enregistré."; return; }
      live.textContent = "Série terminée : " + r.points + "/" + r.maximum + ". Enregistrement…";
      const ok = window.MBFAccount && window.MBFAccount.recordExercise
        ? await window.MBFAccount.recordExercise({ exercise_id: x.id, exercise_version: x.version, series_id: s.id, points: r.points, maximum: r.maximum })
        : false;
      live.textContent = "Série terminée : " + r.points + "/" + r.maximum + (ok ? ". Résultat enregistré dans ton compte." : window.MBFAccount ? ". Résultat non confirmé : réessaie la série plus tard." : ".");
    }
    // Leaving the notion removes the frames: unmount them so no channel stays open.
    const watch = new MutationObserver(() => { if (!hub.isConnected) { watch.disconnect(); for (const panel of panels.values()) panel.handle.unmount(); panels.clear(); } });
    watch.observe(document.body, { childList: true, subtree: true });
    showMenu();
  }
  function summarize(xs) {
    let series = 0, done = 0, best = 0, attempts = 0, lastDate = null, exercisesDone = 0;
    for (const x of xs) { const p = progressOf(x); let any = false; for (const s of x.series) { series++; const r = p.series[s.id]; if (!r) continue; attempts += r.tentatives || 0; if (r.dernier) { done++; any = true; best += Math.max(0, ratio(r.meilleur)); if (!lastDate || r.dernier.date > lastDate) lastDate = r.dernier.date; } } if (any) exercisesDone++; }
    return series ? { exercises: xs.length, exercisesDone, series, done, attempts, best: done ? best / done : null, lastDate } : null;
  }
  const published = () => (data ? data.exercices.filter(x => x.statut === "publie" && Array.isArray(x.series)) : []);
  const summary = moduleId => summarize(published().filter(x => Array.isArray(x.rattachements) && x.rattachements.includes(moduleId)));
  const summaryAll = () => summarize(published());
  // AVATAR-07 : résumé des exercices distincts rattachés à un ensemble de notions (badges de poésie).
  const summaryFor = ids => summarize(published().filter(x => Array.isArray(x.rattachements) && x.rattachements.some(id => ids.includes(id))));
  window.MBFExercices = { ready, attachedTo, mount, allowsPreview: () => LAB, summary, summaryAll, summaryFor };
})();
