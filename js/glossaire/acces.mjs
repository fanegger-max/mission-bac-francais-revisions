import { rechercher, localiser } from "./recherche.mjs";

// Cache mémoire par instance, sans données personnelles ni stockage persistant.
export function creerGlossaire({ base = new URL("./", import.meta.url), fetcher = globalThis.fetch, secours = [], delai = 5000 } = {}) {
  const racine = new URL(String(base));
  if (!racine.pathname.endsWith("/")) racine.pathname += "/";
  const cache = new Map();
  const locaux = new Map(secours.filter(e => e && e.id && e.statut === "valide" && e.definition_simple).map(e => [e.id, e]));
  function lire(fichier, verifier) {
    if (cache.has(fichier)) return cache.get(fichier);
    const controle = new AbortController();
    let minuterie;
    const demande = Promise.resolve().then(async () => {
      const reponse = await fetcher(new URL(fichier, racine), { signal: controle.signal });
      if (!reponse.ok) throw new Error("Glossaire indisponible : " + reponse.status);
      const data = await reponse.json();
      if (!verifier(data)) throw new Error("Format lexical incompatible : " + fichier);
      return data;
    });
    const limite = new Promise((_, rejeter) => {
      minuterie = setTimeout(() => { controle.abort(); rejeter(new Error("Délai lexical dépassé")); }, delai);
    });
    const attente = Promise.race([demande, limite]).finally(() => clearTimeout(minuterie)).catch(erreur => {
      if (cache.get(fichier) === attente) cache.delete(fichier);
      throw erreur;
    });
    cache.set(fichier, attente);
    return attente;
  }
  const index = () => lire("index.json", d => d?.version === 2 && Array.isArray(d.entrees));
  async function fiche(id, options = {}) {
    const entree = localiser(await index(), id, options);
    if (!entree) return null;
    if (!/^entrees\/[a-z0-9-]+\.json$/.test(entree.fichier)) throw new Error("Chemin lexical invalide");
    const lot = await lire(entree.fichier, Array.isArray);
    const resultat = lot.find(e => e.id === id);
    if (!resultat) throw new Error("Fiche absente de son lot : " + id);
    if (!options.brouillons && resultat.statut !== "valide") return null;
    return resultat;
  }
  // Le consommateur choisit explicitement ce mode et reçoit la provenance.
  async function aide(id) {
    try {
      const resultat = await fiche(id);
      return { fiche: resultat, source: resultat ? "central" : "absent" };
    } catch {
      const resultat = locaux.get(id) ?? null;
      return { fiche: resultat, source: resultat ? "local" : "indisponible" };
    }
  }
  return Object.freeze({
    rechercher: async (requete, options = {}) => rechercher(await index(), requete, options),
    localiser: async (id, options = {}) => localiser(await index(), id, options),
    fiche, aide,
    viderCache: () => cache.clear()
  });
}
