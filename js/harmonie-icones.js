// ERGO-04 — pictogrammes communs (PROPOSITION). Même dessin que l'espace enseignant V55 : trait fin ardoise, aplat pastel.
// Remplace seulement les symboles typographiques décoratifs (⌂ ＋ ✓ ▦ ▤ ⚙ Aa ⌛ …) ; libellés, rôles et actions inchangés.
// À la généralisation, ces dessins seront posés directement à la création des boutons, sans observation de la page.
(function () {
  "use strict";
  const D = {
    accueil: ['#b9d4e7', '<path d="M5 15 16 5l11 10v12H5z"/><path d="M13 27v-8h6v8" fill="#fff"/>'],
    notions: ['#b9d4e7', '<path d="M16 8Q9 3 3 7v19q7-4 13 0 7-4 13 0V7q-7-4-13 1zM16 8v18"/>'],
    parcours: ['#c3dabf', '<circle cx="7" cy="25" r="3"/><circle cx="25" cy="7" r="3"/><path d="M10 25h10q7 0 7-6t-7-5h-8q-6 0-6-4t6-4h10" fill="none"/>'],
    tableau: ['#d5c5e8', '<rect x="5" y="5" width="10" height="10" rx="2"/><rect x="18" y="5" width="9" height="10" rx="2"/><rect x="5" y="18" width="10" height="9" rx="2"/><rect x="18" y="18" width="9" height="9" rx="2"/>'],
    fiches: ['#b9d4e7', '<rect x="6" y="5" width="21" height="24" rx="3"/><path d="M11 12h11m-11 6h11m-11 6h7" fill="none"/>'],
    options: ['#e6dcc4', '<path d="M4 9h24M4 16h24M4 23h24" fill="none"/><circle cx="11" cy="9" r="3"/><circle cx="21" cy="16" r="3"/><circle cx="13" cy="23" r="3"/>'],
    toutes: ['#d6dfe4', '<circle cx="9" cy="9" r="4"/><circle cx="23" cy="9" r="4"/><circle cx="9" cy="23" r="4"/><circle cx="23" cy="23" r="4"/>'],
    plume: ['#eac8a9', '<path d="M6 5h16v23H6z"/><path d="M10 11h8m-8 5h6M18 23l10-12 3 3-10 12-5 2z"/>'],
    grammaire: ['#b9d4e7', '<rect x="3" y="11" width="10" height="10" rx="2"/><rect x="16" y="11" width="13" height="10" rx="2" fill="#c3dabf"/><path d="M8 11V7h15v4M3 26h26" fill="none"/>'],
    methodes: ['#c0d8c3', '<rect x="6" y="7" width="21" height="22" rx="3"/><rect x="11" y="3" width="11" height="7" rx="2"/><path d="m11 19 4 4 8-9" fill="none"/>'],
    histoire: ['#d5c5e8', '<circle cx="16" cy="16" r="12"/><path d="M16 8v9l6 3" fill="none"/>'],
    lexique: ['#e9d9a6', '<path d="M4 6h24v16H15l-6 6v-6H4z"/><path d="M9 12h14m-14 5h9" fill="none"/>'],
    reussi: ['#c8d6df', '<rect x="5" y="5" width="22" height="22" rx="5"/><path d="m10 16 4 5 8-10" fill="none"/>'],
    etoile: ['#e9cd88', '<path d="m16 3 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/>'],
    progres: ['#eedd9a', '<path d="M4 27h24M7 27v-7h5v7m2 0V14h5v13m2 0V7h5v20"/>'],
    reprendre: ['#eab99c', '<path d="M26 16a10 10 0 1 1-3-7l3 3m0-7v7h-7" fill="none"/><circle cx="16" cy="16" r="3"/>'],
    decouvrir: ['#b9d4e7', '<circle cx="16" cy="16" r="12"/><path d="m21 11-3 7-7 3 3-7z" fill="#fff"/>'],
    ressource: ['#b9d4e7', '<path d="M13 7H6v19h19v-7"/><path d="M18 5h9v9M27 5 15 17" fill="none"/>'],
  };
  const svg = k => '<svg class="mbf-icone" viewBox="0 0 36 36" aria-hidden="true" focusable="false"><g transform="translate(2 2)" fill="' + D[k][0] + '" stroke="#526a65" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + D[k][1] + "</g></svg>";
  const MENU = { "⌂": "accueil", "＋": "notions", "✓": "parcours", "▦": "tableau", "▤": "fiches", "⚙": "options" };
  const DOMAINE = { "✦": "toutes", "Aa": "grammaire", "Ab": "lexique", "▤": "notions", "✎": "plume", "⌛": "histoire", "✓": "methodes", "◇": "toutes" };
  const INDICATEUR = { "✓": "reussi", "★": "etoile", "↗": "progres", "↻": "reprendre", "◇": "decouvrir" };
  function remplacer(sel, table, defaut) {
    for (const n of document.querySelectorAll(sel + ":not(.a-icone)")) {
      const k = table[n.textContent.trim()] || defaut; if (!k) continue;
      n.innerHTML = svg(k); n.classList.add("a-icone"); n.setAttribute("aria-hidden", "true");
    }
  }
  function peindre() {
    for (const b of document.querySelectorAll("nav.workspace-nav button")) {
      if (b.querySelector(".mbf-icone")) continue;
      const m = /^(\S)\s+(.+)$/u.exec(b.textContent.trim()), k = m && MENU[m[1]]; if (!k) continue;
      b.textContent = m[2]; b.insertAdjacentHTML("afterbegin", svg(k));
    }
    remplacer("#app .domain-symbol", DOMAINE); remplacer("#app .metric-icon", INDICATEUR); remplacer("#app .resource-icon", {}, "ressource");
  }
  let prevu = false;
  const demarrer = () => { new MutationObserver(() => { if (!prevu) { prevu = true; requestAnimationFrame(() => { prevu = false; peindre(); }); } }).observe(document.getElementById("app"), { childList: true, subtree: true }); peindre(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer, { once: true }); else demarrer();
})();
