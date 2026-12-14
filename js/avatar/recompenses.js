/* AVATAR-03 (familles, sous-catégories, niveaux) et AVATAR-04 (règles de déblocage) — PROPOSITION à valider.
   Déclaratif et pur : aucune lecture ni écriture de stockage. evaluate(indicateurs, dejaObtenus) renvoie les
   récompenses obtenues ; un acquis n'est jamais retiré (union avec dejaObtenus).
   Les indicateurs sont tous des comptes CUMULÉS d'éléments DISTINCTS, calculables à partir des données déjà
   enregistrées par le moteur (aucun nouveau stockage) ; « calculable: false » = donnée pas encore disponible. */
(function (root) {
  'use strict';
  const NIVEAUX = ['bronze', 'argent', 'or', 'platine'];
  const VALEURS = { decouverte: 'Découverte', progression: 'Progression personnelle', correction: 'Correction des erreurs', maitrise: 'Maîtrise', memorisation: 'Mémorisation durable', regularite: 'Retour et constance' };
  const FAMILLES = [
    { id: 'poesie', label: 'Poésie', sous: { versification: 'Versification', figures: 'Figures de style' } },
    { id: 'grammaire', label: 'Grammaire', sous: { notions: 'Notions de grammaire', domaine: 'Domaine complet' } },
    { id: 'lexique', label: 'Lexique', sous: { entrainement: 'Entraînement lexical', erreurs: 'Mots retrouvés' } },
    { id: 'expression', label: 'Expression', sous: { methodes: 'Méthodes du bac', phrases: 'Construire mes phrases' } },
    { id: 'culture', label: 'Culture littéraire', sous: { oeuvres: 'Œuvres et mouvements', notions: 'Notions littéraires' } },
    { id: 'oral', label: 'Oral', sous: { preparation: 'Préparer l\'oral' } },
    { id: 'memorisation', label: 'Mémorisation', sous: { rappels: 'Rappels espacés', durable: 'Maîtrise durable' } },
    { id: 'perseverance', label: 'Persévérance', sous: { progression: 'Notions terminées', erreurs: 'Corriger ses erreurs', entrainement: 'Entraînement', retour: 'Retour et constance' } },
    { id: 'maitrise', label: 'Maîtrise', sous: { minitests: 'Mini-tests', notions: 'Notions maîtrisées' } },
  ];
  /* Indicateurs : source = données existantes (moteur, exercices, lexique). */
  const INDICATEURS = [
    { id: 'notionsTerminees', label: 'Notions terminées', max: 30, source: 'finishedEver (déjà utilisé par les trophées actuels)' },
    { id: 'miniTestsParfaits', label: 'Notions avec un mini-test à 5/5', max: 30, source: 'assessments (réponses du mini-test)' },
    { id: 'notionsMaitrisees', label: 'Notions maîtrisées (deux mini-tests réussis, jours différents)', max: 30, source: 'testDays (règle de maîtrise d\'ERGO-03)' },
    { id: 'maitriseDurable', label: 'Notions encore réussies 30 jours après leur maîtrise', max: 20, source: 'testDays (jours des mini-tests)' },
    { id: 'grammaireMaitrisees', label: 'Notions de grammaire maîtrisées', max: 15, source: 'testDays + catégorie Grammaire' },
    { id: 'poesieMaitrisees', label: 'Notions de poésie maîtrisées (versification, figures)', max: 6, source: 'testDays + notions de poésie' },
    { id: 'seriesVersification', label: 'Séries de versification terminées (exercices homologués)', max: 30, source: 'enregistrements d\'exercices (exercise_record) et progression PERSIST' },
    { id: 'exercicesVersification', label: 'Exercices de versification différents commencés', max: 10, source: 'progression des exercices (PERSIST)' },
    { id: 'seriesExercices', label: 'Séries d\'exercices terminées (tous domaines)', max: 40, source: 'MBFExercices.summaryAll (déjà utilisé par « Main à la pâte »)' },
    { id: 'questionsCorrigees', label: 'Questions réussies après une erreur', max: 60, source: 'history (attempts, correct, lastCorrect)' },
    { id: 'rappelsEspaces', label: 'Questions réussies de nouveau 7 jours ou plus après', max: 80, calculable: false, source: 'history ne garde que le jour de la dernière réponse : raccordement à préciser' },
    { id: 'joursActifs', label: 'Jours de travail distincts (cumulés, jamais consécutifs)', max: 60, source: 'history (jours) et testDays' },
    { id: 'retours', label: 'Reprises après une pause de 14 jours ou plus', max: 5, source: 'jours de travail distincts' },
    { id: 'lexiqueEntrainements', label: 'Entraînements lexicaux terminés (catégorie et niveau différents)', max: 20, source: 'progression du lexique (completed)' },
    { id: 'lexiqueCorriges', label: 'Mots retrouvés après une erreur', max: 40, calculable: false, source: 'le lexique efface l\'erreur une fois le mot retrouvé : raccordement à préciser' },
    { id: 'lexiqueCategorieComplete', label: 'Catégories lexicales terminées à tous les niveaux', max: 5, source: 'progression du lexique (completed)' },
    { id: 'methodesTerminees', label: 'Notions de méthode terminées', max: 10, source: 'finishedEver + catégorie Méthodes' },
    { id: 'oeuvresTravaillees', label: 'Œuvres ou mouvements travaillés', max: 12, source: 'étapes terminées sur les œuvres (completed)' },
    { id: 'oral', label: 'Activités d\'oral terminées', max: 10, calculable: false, source: 'aucune donnée d\'oral dans le moteur aujourd\'hui' },
    { id: 'phrases', label: 'Exercices « Construire mes phrases » terminés', max: 10, calculable: false, source: 'raccordement prévu en ERGO-03.5' },
  ];
  /* Trophées existants du moteur : conservés tels quels (identifiant, intitulé, condition), seulement rangés dans une famille. */
  const EXISTANTS = { first: 'Décollage réussi', three: 'Sur la bonne voie', ten: 'Explorateur', mission: 'Mission accomplie', perfect: 'Dans le mille', recover: 'Belle remontée', series: 'Main à la pâte', grammar: 'As de la grammaire', literary: 'Plume d\'or', methods: 'Stratège du bac' };
  const b = (id, famille, sous, niveau, label, condition, ind, seuil, valeur, extra) => Object.assign({ id, famille, sous, niveau, label, condition, ind, seuil, valeur }, extra || {});
  const BADGES = [
    // Poésie
    b('poe-b', 'poesie', 'versification', 'bronze', 'Premiers vers', 'Terminer une série d\'un exercice de versification homologué.', 'seriesVersification', 1, 'decouverte', { avatar: 'accOreilles:plume' }),
    b('poe-a', 'poesie', 'versification', 'argent', 'Oreille du poète', 'Terminer des séries dans 4 exercices de versification différents.', 'exercicesVersification', 4, 'progression', { avatar: 'decor:carnet' }),
    b('poe-o', 'poesie', 'figures', 'or', 'Maître des mètres', 'Maîtriser 3 notions de poésie (versification, figures de style).', 'poesieMaitrisees', 3, 'maitrise'),
    // Grammaire
    b('gra-b', 'grammaire', 'notions', 'bronze', 'Accords parfaits', 'Maîtriser une notion de grammaire.', 'grammaireMaitrisees', 1, 'maitrise', { avatar: 'accBuste:badge' }),
    b('gra-a', 'grammaire', 'notions', 'argent', 'Analyste', 'Maîtriser 5 notions de grammaire.', 'grammaireMaitrisees', 5, 'progression'),
    b('grammar', 'grammaire', 'domaine', 'or', EXISTANTS.grammar, 'Trophée existant, inchangé : maîtriser toutes les questions générales de grammaire accessibles en seconde.', null, null, 'maitrise', { existant: true }),
    // Lexique
    b('lex-b', 'lexique', 'entrainement', 'bronze', 'Marque-page', 'Terminer 3 entraînements lexicaux différents.', 'lexiqueEntrainements', 3, 'decouverte', { avatar: 'accBuste:marque' }),
    b('lex-a', 'lexique', 'erreurs', 'argent', 'Mots retrouvés', 'Retrouver 15 mots différents après une erreur.', 'lexiqueCorriges', 15, 'correction'),
    b('lex-o', 'lexique', 'entrainement', 'or', 'Lexicographe', 'Terminer une catégorie lexicale à tous ses niveaux.', 'lexiqueCategorieComplete', 1, 'maitrise'),
    // Expression
    b('exp-b', 'expression', 'methodes', 'bronze', 'Première plume', 'Terminer une notion de méthode.', 'methodesTerminees', 1, 'decouverte', { avatar: 'accBuste:stylo' }),
    b('exp-a', 'expression', 'methodes', 'argent', 'Architecte du texte', 'Terminer 3 notions de méthode.', 'methodesTerminees', 3, 'progression'),
    b('methods', 'expression', 'methodes', 'or', EXISTANTS.methods, 'Trophée existant, inchangé : maîtriser toutes les questions générales de méthode accessibles en seconde.', null, null, 'maitrise', { existant: true }),
    b('exp-p', 'expression', 'phrases', 'bronze', 'Phrases construites', 'Terminer 3 exercices « Construire mes phrases » (après ERGO-03.5).', 'phrases', 3, 'decouverte'),
    // Culture littéraire
    b('cul-b', 'culture', 'oeuvres', 'bronze', 'Esprit curieux', 'Travailler une œuvre ou un mouvement.', 'oeuvresTravaillees', 1, 'decouverte', { avatar: 'outfit:pullbiblio' }),
    b('cul-a', 'culture', 'oeuvres', 'argent', 'Bibliothèque intérieure', 'Travailler 4 œuvres ou mouvements.', 'oeuvresTravaillees', 4, 'progression', { avatar: 'decor:biblio' }),
    b('literary', 'culture', 'notions', 'or', EXISTANTS.literary, 'Trophée existant, inchangé : maîtriser toutes les questions générales de notions littéraires accessibles en seconde.', null, null, 'maitrise', { existant: true }),
    // Oral (données pas encore disponibles)
    b('ora-b', 'oral', 'preparation', 'bronze', 'Première prise de parole', 'Terminer une activité d\'oral (quand l\'oral sera dans le moteur).', 'oral', 1, 'decouverte', { avatar: 'accBuste:micro' }),
    b('ora-a', 'oral', 'preparation', 'argent', 'En scène', 'Terminer 4 activités d\'oral différentes.', 'oral', 4, 'progression', { avatar: 'outfit:vestescene' }),
    b('ora-o', 'oral', 'preparation', 'or', 'Sous les projecteurs', 'Terminer 8 activités d\'oral différentes.', 'oral', 8, 'maitrise', { avatar: 'decor:scene' }),
    // Mémorisation
    b('mem-b', 'memorisation', 'rappels', 'bronze', 'Ça me revient', 'Réussir de nouveau 5 questions différentes, au moins 7 jours après.', 'rappelsEspaces', 5, 'memorisation'),
    b('mem-a', 'memorisation', 'rappels', 'argent', 'Étoile de mémoire', 'Réussir de nouveau 25 questions différentes, au moins 7 jours après.', 'rappelsEspaces', 25, 'memorisation', { avatar: 'accBuste:etoile' }),
    b('mem-o', 'memorisation', 'durable', 'or', 'Mémoire solide', 'Réussir encore 3 notions 30 jours après leur maîtrise.', 'maitriseDurable', 3, 'memorisation'),
    b('mem-p', 'memorisation', 'durable', 'platine', 'Nuit étoilée', 'Réussir encore 10 notions 30 jours après leur maîtrise.', 'maitriseDurable', 10, 'memorisation', { avatar: 'decor:nuit' }),
    // Persévérance
    b('first', 'perseverance', 'progression', 'bronze', EXISTANTS.first, 'Trophée existant, inchangé : terminer une notion.', null, null, 'decouverte', { existant: true }),
    b('three', 'perseverance', 'progression', 'argent', EXISTANTS.three, 'Trophée existant, inchangé : terminer 3 notions.', null, null, 'progression', { existant: true }),
    b('ten', 'perseverance', 'progression', 'or', EXISTANTS.ten, 'Trophée existant, inchangé : terminer 10 notions.', null, null, 'progression', { existant: true }),
    b('mission', 'perseverance', 'progression', 'platine', EXISTANTS.mission, 'Trophée existant, inchangé : terminer 20 notions.', null, null, 'progression', { existant: true }),
    b('recover', 'perseverance', 'erreurs', 'bronze', EXISTANTS.recover, 'Trophée existant, inchangé : réussir une question après une erreur.', null, null, 'correction', { existant: true }),
    b('per-a', 'perseverance', 'erreurs', 'argent', 'Rien ne m\'arrête', 'Réussir 20 questions différentes après une erreur.', 'questionsCorrigees', 20, 'correction', { avatar: 'accBuste:sablier' }),
    b('series', 'perseverance', 'entrainement', 'argent', EXISTANTS.series, 'Trophée existant, inchangé : terminer 10 séries d\'exercices interactifs.', null, null, 'progression', { existant: true }),
    b('per-r', 'perseverance', 'retour', 'bronze', 'Bon retour', 'Reprendre ses révisions après une pause de 14 jours ou plus.', 'retours', 1, 'regularite'),
    b('per-o', 'perseverance', 'retour', 'or', 'Au long cours', 'Travailler 30 jours différents, à ton rythme (jamais besoin de jours consécutifs).', 'joursActifs', 30, 'regularite'),
    // Maîtrise
    b('perfect', 'maitrise', 'minitests', 'bronze', EXISTANTS.perfect, 'Trophée existant, inchangé : réussir un mini-test à 5/5.', null, null, 'maitrise', { existant: true }),
    b('mai-a', 'maitrise', 'notions', 'argent', 'Maîtrise confirmée', 'Maîtriser 3 notions (deux mini-tests réussis, des jours différents).', 'notionsMaitrisees', 3, 'maitrise'),
    b('mai-o', 'maitrise', 'notions', 'or', 'Couronne de laurier', 'Maîtriser 10 notions.', 'notionsMaitrisees', 10, 'maitrise', { avatar: 'accTete:laurier' }),
    b('mai-p', 'maitrise', 'notions', 'platine', 'Grande maîtrise', 'Maîtriser 20 notions.', 'notionsMaitrisees', 20, 'maitrise'),
  ];
  /* Trophées existants : simulés depuis les mêmes indicateurs, avec leurs conditions actuelles (approximation pour le simulateur seulement). */
  const SIM_EXISTANTS = { first: ['notionsTerminees', 1], three: ['notionsTerminees', 3], ten: ['notionsTerminees', 10], mission: ['notionsTerminees', 20], perfect: ['miniTestsParfaits', 1], recover: ['questionsCorrigees', 1], series: ['seriesExercices', 10], grammar: ['grammaireMaitrisees', 15], literary: ['oeuvresTravaillees', 12], methods: ['methodesTerminees', 10] };
  const GARDE_FOUS = [
    'Comptes d\'éléments distincts : refaire le même mini-test le même jour, rejouer une série déjà terminée ou répondre plusieurs fois à la même question ne fait pas avancer.',
    'Seuls les exercices homologués comptent ; un aperçu n\'est jamais enregistré.',
    'Aucune série de jours consécutifs, aucune obligation quotidienne, aucun compte à rebours : les jours de travail se cumulent, à ton rythme.',
    'Une pause n\'enlève rien ; reprendre après une pause est même valorisé (« Bon retour »).',
    'Un acquis n\'est jamais retiré, même si un résultat baisse ensuite.',
    'Aucune récompense ne donne d\'avantage dans les révisions ; aucune ne s\'achète.',
    'Seuils modestes au bronze, pour que chaque élève, débutant ou non, obtienne vite une première récompense ; pas de classement.',
  ];
  function progress(badge, ind) { const k = badge.existant ? SIM_EXISTANTS[badge.id] : [badge.ind, badge.seuil]; return { have: Math.min(ind[k[0]] || 0, k[1]), need: k[1], ind: k[0] }; }
  function evaluate(ind, dejaObtenus) {
    const earned = new Set(dejaObtenus || []);
    for (const x of BADGES) { const p = progress(x, ind); const def = INDICATEURS.find((i) => i.id === p.ind); if (def && def.calculable === false && !ind.__simulerNonCalculables) continue; if (p.have >= p.need) earned.add(x.id); }
    return earned;
  }
  const avatarKeys = (earned) => BADGES.filter((x) => x.avatar && earned.has(x.id)).map((x) => x.avatar);
  root.MBFRecompenses = { NIVEAUX, VALEURS, FAMILLES, INDICATEURS, BADGES, EXISTANTS, GARDE_FOUS, progress, evaluate, avatarKeys };
})(window);
