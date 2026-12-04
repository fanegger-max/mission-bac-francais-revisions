"use strict";
(async () => {
  const el = (tag, text, parent) => { const node = document.createElement(tag); if (text) node.textContent = text; parent?.append(node); return node; };
  const byId = id => document.getElementById(id);
  try {
    const params = new URLSearchParams(location.search), id = params.get("oeuvre"), themeId = params.get("theme");
    const response = await fetch("./data/catalogue.json", { cache: "no-cache" });
    if (!response.ok) throw Error("Catalogue indisponible");
    const catalogue = await response.json(), module = catalogue.modules.find(item => item.id === id);
    if (!module || !window.MBFWorks.configs[id]) throw Error("Œuvre indisponible");
    const theme = window.MBFWorks.build(module).themes.find(item => item.id === themeId);
    if (!theme) throw Error("Partie indisponible");
    const title = module.title + " — " + theme.title;
    byId("title").textContent = title; document.title = title;
    byId("back").href = window.MBFWorks.url(id);
    const source = module.tasks.find(task => task.id === "cours")?.url;
    byId("original").hidden = !source; if (source) byId("original").href = source;
    const key = "mbf-lecture-" + id + "-" + themeId + "-v1";
    let drafts = {}, storage = true;
    try { const saved = JSON.parse(localStorage.getItem(key) || "{}"); if (saved && typeof saved === "object" && !Array.isArray(saved)) drafts = saved; } catch {}
    const fields = [];
    function update() {
      const count = fields.filter(field => field.input.value.trim()).length;
      byId("progress").max = fields.length; byId("progress").value = count;
      byId("status").textContent = `${count} / ${fields.length} réponses rédigées` + (storage ? " — sauvegardées dans ce navigateur." : " — sauvegarde indisponible : imprime tes réponses avant de quitter.");
    }
    function save() { try { localStorage.setItem(key, JSON.stringify(drafts)); } catch { storage = false; } update(); }
    for (const [index, question] of theme.questions.entries()) {
      const card = el("div", "", byId("fields")); card.className = "question";
      const label = el("label", (index + 1) + ". " + question.prompt, card);
      if (["on-ne-badine-pas-avec-l-amour","therese-raquin"].includes(id)) void import("./glossaire/panneau.mjs").then(m=>m.installerAideContextuelle(label.parentElement,question.id)).catch(()=>{});
      const input = el("textarea", "", card); input.id = "answer-" + index; label.htmlFor = input.id;
      input.placeholder = "J’explique avec mes propres mots et je m’appuie sur le cours…";
      input.value = typeof drafts[question.id] === "string" ? drafts[question.id] : "";
      input.oninput = () => { drafts[question.id] = input.value; save(); };
      const toggle = el("button", "Comparer avec la correction", card); toggle.type = "button";
      const correction = el("div", "", card); correction.className = "correction"; correction.hidden = true;
      el("strong", "Proposition de correction", correction);
      el("p", question.explanation, correction);
      el("small", "Compare le sens de ta réponse et les éléments qui la justifient. Une formulation différente peut convenir.", correction);
      toggle.onclick = () => { correction.hidden = !correction.hidden; toggle.setAttribute("aria-expanded", String(!correction.hidden)); };
      fields.push({ input, question, correction, toggle });
    }
    update();
    for (const button of byId("modes").querySelectorAll("button")) button.onclick = () => {
      byId("split").dataset.mode = button.dataset.mode;
      byId("modes").querySelectorAll("button").forEach(other => other.setAttribute("aria-pressed", String(other === button)));
    };
    byId("correct").onclick = () => fields.forEach(field => { field.correction.hidden = false; field.toggle.setAttribute("aria-expanded", "true"); });
    document.querySelectorAll("[data-print]").forEach(button => { button.onclick = () => {
      const target = byId("print"); target.replaceChildren(); el("h1", title, target);
      for (const field of fields) {
        const part = el("div", "", target); part.className = "print-question";
        el("h2", field.question.prompt, part);
        el("p", button.dataset.print === "correction" ? field.question.explanation : button.dataset.print === "answers" ? field.input.value || "Réponse non rédigée" : "\n\n\n\n", part);
      }
      window.print();
    }; });
    const course = byId("course-content"); course.replaceChildren();
    if (!source) {
      el("h3", "Travaille avec tes notes de cours", course);
      el("p", "Le cours de Pot-Bouille n’est pas encore disponible sur le site. Tu peux conserver tes notes ici et répondre au questionnaire à droite.", course);
      const notes = el("textarea", "", course); notes.setAttribute("aria-label", "Mes notes de cours");
      notes.value = typeof drafts.notes === "string" ? drafts.notes : "";
      notes.oninput = () => { drafts.notes = notes.value; save(); };
    } else {
      const result = await fetch("./data/lectures-oeuvres/" + encodeURIComponent(id) + ".json", { cache: "no-cache" });
      if (!result.ok) throw Error("Le cours intégré n’a pas pu être chargé. Le cours original reste accessible en bas de page.");
      const snapshot = await result.json();
      // HTML is sanitized with a tag/attribute allowlist by scripts/sync-cours.cjs.
      course.innerHTML = snapshot.html;
      const headings = [...course.querySelectorAll("h2,h3,summary")];
      if (headings.length) {
        const label = el("label", "Aller à une partie du cours", course), select = el("select", "", label);
        course.prepend(label);
        el("option", "Choisir une partie…", select).value = "";
        headings.forEach((heading, index) => { const option = el("option", heading.textContent.trim().slice(0, 100), select); option.value = String(index); });
        select.onchange = () => { if (!select.value) return; const heading = headings[Number(select.value)]; for (let parent = heading.parentElement; parent && parent !== course; parent = parent.parentElement) if (parent.tagName === "DETAILS") parent.open = true; if (heading.tagName === "SUMMARY") heading.parentElement.open = true; heading.scrollIntoView({ block: "start" }); };
      }
      course.querySelectorAll("a").forEach(link => { link.target = "_blank"; link.rel = "noopener noreferrer"; });
      const anchor = new URL(source).hash.slice(1);
      const target = anchor && [...course.querySelectorAll("[id]")].find(node => node.id === anchor);
      if (target) { for (let parent = target.parentElement; parent && parent !== course; parent = parent.parentElement) if (parent.tagName === "DETAILS") parent.open = true; course.scrollTop = Math.max(0, target.offsetTop - course.offsetTop); }
    }
  } catch (error) { byId("status").textContent = error.message; }
})();
