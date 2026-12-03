"use strict";
window.MBFWorks = {
  configs: {
    "louise-labe": { author: "Louise Labé", themes: [
      { id: "amour", title: "L’expérience amoureuse", numbers: [1, 2, 3], hint: "Observe les sentiments, leurs contradictions et leur expression." },
      { id: "parole", title: "La parole poétique", numbers: [4, 5, 6], hint: "Relie la voix poétique, la forme et les effets produits." },
      { id: "analyse", title: "Analyser et interpréter", numbers: [7, 8], hint: "Appuie ton interprétation sur les procédés du sonnet." }
    ] },
    "on-ne-badine-pas-avec-l-amour": { author: "Alfred de Musset", themes: [
      { id: "personnages", title: "Les personnages et leurs sentiments", numbers: [1, 2, 3], hint: "Distingue les sentiments, la méfiance et les manipulations." },
      { id: "parole", title: "Les jeux du cœur et de la parole", numbers: [4, 5, 6], hint: "Observe à qui les paroles sont adressées et leurs conséquences." },
      { id: "enjeux", title: "Les enjeux littéraires et la dissertation", numbers: [7, 8], hint: "Relie les formes théâtrales aux enjeux de la parole." }
    ] },
    "pour-un-oui-pour-un-non": { author: "Nathalie Sarraute", themes: [
      { id: "dialogue", title: "Les personnages et la parole", numbers: [1, 2, 3], hint: "Observe les identités, les intonations et les réactions intérieures." },
      { id: "dispute", title: "Comprendre la dispute", numbers: [4, 5, 6], hint: "Distingue ce qui est prononcé et ce qui est compris." },
      { id: "enjeux", title: "Interpréter et préparer la dissertation", numbers: [7, 8], hint: "Relie la dispute aux valeurs et aux difficultés de communication." }
    ] },
    "pot-bouille": { author: "Émile Zola", themes: [
      { id: "univers", title: "L’immeuble et le monde bourgeois", numbers: [1, 2, 3], hint: "Relie le personnage, les lieux et le projet du cycle romanesque." },
      { id: "critique", title: "La critique de la bourgeoisie", numbers: [4, 5, 6], hint: "Compare les apparences publiques et les comportements privés." },
      { id: "naturalisme", title: "Le naturalisme et l’interprétation", numbers: [7, 8], hint: "Observe comment les lieux et le milieu influencent les comportements." }
    ] },
    "therese-raquin": { author: "Émile Zola", themes: [
      { id: "intrigue", title: "Les personnages, le désir et le crime", numbers: [1, 2, 3], hint: "Reconstitue la situation de Thérèse et les conséquences de la rencontre." },
      { id: "projet", title: "Le projet de Zola et le milieu", numbers: [4, 5, 6], hint: "Relie l’étude des tempéraments, le décor et les situations du drame." },
      { id: "passions", title: "L’anatomie des passions", numbers: [7, 8], hint: "Observe les réactions du corps et l’issue du parcours des amants." }
    ] },
    "entretiens-sur-la-pluralite-des-mondes": { author: "Bernard de Fontenelle", themes: [
      { id: "dialogue", title: "Le dialogue et la découverte du savoir", numbers: [1, 2, 3], hint: "Observe la progression des entretiens et le rôle des interlocuteurs.", readingUrl: "./lecture-guidee-fontenelle-dialogue.html" },
      { id: "plaire", title: "Plaire et instruire", numbers: [4, 5, 6], hint: "Relie le cadre plaisant, l’accessibilité et le sérieux du savoir.", readingUrl: "./lecture-guidee-fontenelle-plaisir.html" },
      { id: "reflexion", title: "L’imagination et la réflexion", numbers: [7, 8], hint: "Explique ce que les images font comprendre au lecteur.", readingUrl: "./lecture-guidee-fontenelle-imagination.html" }
    ], extraReadings: ["auteur", "presentation", "personnage-feminin", "dialogue", "construction", "connaissances", "demarche", "imagination", "plaisir", "gout-science"] }
  },
  url(id, custom = false) { return "./parcours-oeuvres.html?oeuvre=" + encodeURIComponent(id) + (custom ? "&mode=personnalise" : ""); },
  build(module) {
    const config = this.configs[module.id];
    if (!config) throw Error("Œuvre indisponible");
    const themes = config.themes.map(theme => {
      const questions = theme.numbers.map(number => module.questions.find(question => question.id === module.id + "-" + number));
      if (questions.some(question => !question)) throw Error("Questions de l’œuvre incomplètes");
      return { id: theme.id, title: theme.title, expectedCount: questions.length, testSize: questions.length,
        readingUrl: theme.readingUrl || "./lecture-guidee-oeuvre.html?oeuvre=" + encodeURIComponent(module.id) + "&theme=" + encodeURIComponent(theme.id),
        memorySheet: questions.map(question => [question.prompt, theme.hint, question.explanation]), questions };
    });
    return { schemaVersion: 1, moduleId: module.id, themes, final: { testSize: Math.min(5, module.questions.length), questions: module.questions } };
  },
  progress(id) {
    const config = this.configs[id];
    if (!config) return null;
    let state = {};
    try { state = JSON.parse(localStorage.getItem("mbf-oeuvre-" + id + "-v1") || "{}"); } catch {}
    if (!state || typeof state !== "object") state = {};
    const valid = theme => state.reading?.[theme.id] === true && state.memory?.[theme.id] === true && state.best?.[theme.id] >= Math.ceil(theme.numbers.length * .8);
    const chosen = Array.isArray(state.selection) ? config.themes.filter(theme => state.selection.includes(theme.id)) : [];
    const custom = state.mode === "personnalise" && chosen.length > 0;
    const active = custom ? chosen : config.themes;
    const global = config.themes.filter(valid).length;
    const final = global === config.themes.length && state.trophy === true;
    const includeFinal = active.length === config.themes.length;
    return { custom, global, final, done: active.filter(valid).length + Number(includeFinal && final), total: active.length + Number(includeFinal), themes: active.length, validated: active.filter(valid).length, totalThemes: config.themes.length };
  }
};
