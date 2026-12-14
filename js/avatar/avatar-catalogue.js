/* AVATAR-02 — catalogue déclaratif de l'avatar (style A, pastel doux).
   Ajouter un élément : une entrée ici + sa fonction de dessin dans avatar-rendu.js.
   Les récompenses (unlock) portent des intitulés, familles et niveaux PROVISOIRES,
   à valider en AVATAR-03 (familles) et AVATAR-04 (conditions). Aucun stockage ici. */
(function (root) {
  'use strict';
  const o = (id, label, extra) => Object.assign({ id, label }, extra || {});
  const lock = (famille, niveau) => ({ unlock: { famille, niveau, regle: null, provisoire: true } });
  const FAMILLES = { poesie: 'Poésie', grammaire: 'Grammaire', lexique: 'Lexique', expression: 'Expression', culture: 'Culture littéraire', oral: 'Oral', memorisation: 'Mémorisation', perseverance: 'Persévérance', maitrise: 'Maîtrise' };
  const NIVEAUX = { bronze: { label: 'Bronze', c: '#a8713a' }, argent: { label: 'Argent', c: '#8b96a1' }, or: { label: 'Or', c: '#b8902a' }, platine: { label: 'Platine', c: '#5f9db0' } };
  const SKIN = [o('s1', 'Très claire', { c: '#f6dfd3' }), o('s2', 'Claire', { c: '#efcfb6' }), o('s3', 'Claire dorée', { c: '#e6bd96' }), o('s4', 'Beige', { c: '#d6a57c' }), o('s5', 'Olive', { c: '#c2925f' }), o('s6', 'Mate', { c: '#a6774f' }), o('s7', 'Brune', { c: '#8a5a3d' }), o('s8', 'Brun profond', { c: '#6d4430' }), o('s9', 'Ébène', { c: '#523426' }), o('s10', 'Ébène profond', { c: '#3b261d' })];
  const HAIRC = [o('h1', 'Noir', { c: '#1f1a1c' }), o('h2', 'Brun foncé', { c: '#3b2a22' }), o('h3', 'Châtain', { c: '#6a4630' }), o('h4', 'Châtain clair', { c: '#8f6b49' }), o('h5', 'Blond foncé', { c: '#b08b57' }), o('h6', 'Blond', { c: '#dcbc7f' }), o('h7', 'Roux', { c: '#a9472b' }), o('h8', 'Cuivré', { c: '#c4703a' }), o('h9', 'Gris', { c: '#9a9a9e' }), o('h10', 'Blanc', { c: '#e8e4de' }), o('h11', 'Bleu nuit', { c: '#2f4a7a' }), o('h12', 'Rose poudré', { c: '#d58ca2' }), o('h13', 'Violet', { c: '#7a5aa8' }), o('h14', 'Vert sauge', { c: '#6f9a7d' })];
  const EYEC = [o('e1', 'Brun foncé', { c: '#3d2618' }), o('e2', 'Brun', { c: '#5e3b22' }), o('e3', 'Noisette', { c: '#8a6a2e' }), o('e4', 'Ambre', { c: '#b07a2a' }), o('e5', 'Vert', { c: '#4f7a4a' }), o('e6', 'Bleu', { c: '#4a74a8' }), o('e7', 'Gris', { c: '#7b8794' })];
  const OUTC = [o('o1', 'Bleu ardoise', { c: '#405c76' }), o('o2', 'Vert forêt', { c: '#466b53' }), o('o3', 'Prune', { c: '#65517e' }), o('o4', 'Terre cuite', { c: '#9a5e47' }), o('o5', 'Sable', { c: '#c9b79c' }), o('o6', 'Anthracite', { c: '#3a3f47' }), o('o7', 'Crème', { c: '#eee6d8' }), o('o8', 'Bordeaux', { c: '#7a2e3a' }), o('o9', 'Moutarde', { c: '#c99a2e' }), o('o10', 'Bleu ciel', { c: '#7fa7cf' })];
  const GROUPS = [['visage', 'Visage'], ['cheveux', 'Cheveux'], ['yeux', 'Yeux et lunettes'], ['tenue', 'Tenue'], ['accessoires', 'Accessoires'], ['decor', 'Décor']];
  // Vignettes : cadrages dans le repère 200 × 240 du portrait.
  const V = { tete: '42 34 116 132', yeux: '62 88 76 50', bouche: '68 120 64 44', portrait: '0 0 200 240', buste: '30 112 140 120', cheveux: '20 14 160 200', haut: '20 6 160 200', lunettes: '52 80 96 64', oreilles: '40 48 130 130' };
  const CATEGORIES = [
    { id: 'face', group: 'visage', label: 'Forme du visage', thumb: V.tete, options: [o('ovale', 'Ovale'), o('rond', 'Rond'), o('carre', 'Carré'), o('coeur', 'Cœur'), o('long', 'Allongé'), o('diamant', 'Diamant')] },
    { id: 'skin', group: 'visage', label: 'Teinte de peau', color: true, options: SKIN },
    { id: 'brows', group: 'visage', label: 'Sourcils', thumb: V.yeux, options: [o('naturels', 'Naturels'), o('epais', 'Épais'), o('arques', 'Arqués'), o('droits', 'Droits'), o('fins', 'Fins')] },
    { id: 'mouth', group: 'visage', label: 'Expression', thumb: V.bouche, options: [o('sourire', 'Sourire'), o('grand', 'Grand sourire'), o('calme', 'Calme'), o('confiant', 'Confiant')] },
    { id: 'details', group: 'visage', label: 'Détails', thumb: V.tete, options: [o('aucun', 'Aucun'), o('taches', 'Taches de rousseur'), o('joues', 'Joues rosées'), o('grain', 'Grain de beauté')] },
    { id: 'facial', group: 'visage', label: 'Pilosité du visage', thumb: V.tete, options: [o('aucune', 'Aucune'), o('duvet', 'Barbe de quelques jours'), o('barbe', 'Barbe'), o('moustache', 'Moustache'), o('bouc', 'Bouc')] },
    { id: 'hair', group: 'cheveux', label: 'Coiffure', thumb: V.cheveux, options: [o('rase', 'Crâne rasé'), o('tondu', 'Très courts'), o('court', 'Courts'), o('volume', 'Courts avec volume'), o('boucles', 'Bouclés courts'), o('afro', 'Afro'), o('milong', 'Mi-longs'), o('carre', 'Carré'), o('long', 'Longs ondulés'), o('locks', 'Locks ou tresses'), o('chignon', 'Chignon'), o('queue', 'Queue-de-cheval')] },
    { id: 'hairColor', group: 'cheveux', label: 'Couleur des cheveux', color: true, options: HAIRC },
    { id: 'headwear', group: 'cheveux', label: 'Couvre-chef', thumb: V.haut, options: [o('aucun', 'Aucun'), o('bonnet', 'Bonnet'), o('casquette', 'Casquette'), o('foulard', 'Foulard'), o('bandeau', 'Bandeau')] },
    { id: 'eyes', group: 'yeux', label: 'Forme des yeux', thumb: V.yeux, options: [o('amande', 'Amande'), o('ronds', 'Ronds'), o('etires', 'Étirés'), o('rieurs', 'Rieurs')] },
    { id: 'eyeColor', group: 'yeux', label: 'Couleur des yeux', color: true, options: EYEC },
    { id: 'glasses', group: 'yeux', label: 'Lunettes', thumb: V.lunettes, options: [o('aucune', 'Aucune'), o('rondes', 'Rondes'), o('rect', 'Rectangulaires'), o('papillon', 'Œil-de-chat'), o('fines', 'Fines dorées'), o('epaisses', 'Épaisses colorées')] },
    { id: 'outfit', group: 'tenue', label: 'Tenue', thumb: V.buste, wardrobe: 'Tenues', options: [o('sweat', 'Sweat à capuche'), o('tshirt', 'T-shirt'), o('chemise', 'Chemise'), o('veste', 'Veste'), o('colroule', 'Col roulé'), o('pullbiblio', 'Pull de la bibliothèque', lock('culture', 'bronze')), o('vestescene', 'Veste de scène', lock('oral', 'argent'))] },
    { id: 'outfitColor', group: 'tenue', label: 'Couleur de la tenue et du couvre-chef', color: true, options: OUTC },
    { id: 'accTete', group: 'accessoires', label: 'Sur la tête', thumb: V.haut, wardrobe: 'Accessoires de tête', options: [o('aucun', 'Aucun'), o('casque', 'Casque audio'), o('laurier', 'Couronne de laurier', lock('maitrise', 'or'))] },
    { id: 'accOreilles', group: 'accessoires', label: 'Aux oreilles', thumb: V.oreilles, wardrobe: 'Accessoires d\'oreilles', options: [o('aucun', 'Aucun'), o('puces', 'Puces'), o('anneaux', 'Anneaux'), o('plume', 'Plume de poète', lock('poesie', 'bronze'))] },
    { id: 'accBuste', group: 'accessoires', label: 'Sur la tenue', thumb: V.buste, wardrobe: 'Insignes et objets', options: [o('aucun', 'Aucun'), o('collier', 'Collier fin'), o('badge', 'Badge « Accords parfaits »', lock('grammaire', 'bronze')), o('marque', 'Marque-page', lock('lexique', 'bronze')), o('stylo', 'Stylo-plume', lock('expression', 'bronze')), o('micro', 'Micro-cravate', lock('oral', 'bronze')), o('sablier', 'Épinglette sablier', lock('perseverance', 'argent')), o('etoile', 'Étoile de mémoire', lock('memorisation', 'argent'))] },
    { id: 'decor', group: 'decor', label: 'Décor', thumb: V.portrait, wardrobe: 'Décors', options: [o('bleu', 'Bleu ciel'), o('vert', 'Vert sauge'), o('mauve', 'Mauve'), o('terre', 'Terre cuite'), o('sable', 'Sable'), o('biblio', 'Bibliothèque', lock('culture', 'argent')), o('carnet', 'Carnet de vers', lock('poesie', 'argent')), o('scene', 'Scène de théâtre', lock('oral', 'or')), o('nuit', 'Nuit étoilée', lock('memorisation', 'platine'))] },
  ];
  const DEFAULT = { schema: 'mbf-avatar/1', face: 'ovale', skin: 's4', brows: 'naturels', mouth: 'sourire', details: 'aucun', facial: 'aucune', hair: 'court', hairColor: 'h2', headwear: 'aucun', eyes: 'amande', eyeColor: 'e2', glasses: 'aucune', outfit: 'sweat', outfitColor: 'o1', accTete: 'aucun', accOreilles: 'aucun', accBuste: 'aucun', decor: 'bleu' };
  const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
  const option = (cat, id) => (CAT[cat] ? CAT[cat].options.find((x) => x.id === id) : null);
  const key = (cat, id) => cat + ':' + id;
  const rewards = () => CATEGORIES.flatMap((c) => c.options.filter((x) => x.unlock).map((x) => ({ cat: c, opt: x, key: key(c.id, x.id) })));
  /* Lecture sûre d'un avatar (préfigure la lecture depuis le compte) : tout identifiant inconnu,
     ou récompense non obtenue, revient à la valeur par défaut. null = pas d'avatar (facultatif). */
  function validate(input, unlocked) {
    if (!input || typeof input !== 'object') return null;
    const has = unlocked instanceof Set ? unlocked : new Set(unlocked || []);
    const out = { schema: 'mbf-avatar/1' };
    for (const c of CATEGORIES) {
      const v = typeof input[c.id] === 'string' ? option(c.id, input[c.id]) : null;
      out[c.id] = v && (!v.unlock || has.has(key(c.id, v.id))) ? v.id : DEFAULT[c.id];
    }
    return out;
  }
  root.MBFAvatar = Object.assign(root.MBFAvatar || {}, { catalogue: { FAMILLES, NIVEAUX, GROUPS, CATEGORIES, CAT, DEFAULT, option, key, rewards, validate } });
})(window);
