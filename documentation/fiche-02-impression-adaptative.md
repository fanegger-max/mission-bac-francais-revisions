# FICHE-02 — Impression adaptative

11 décembre 2026. Travail sur `codex/fiche-02-impression-adaptative`, depuis `90a38899e63d78142cf5d972a18e0bdf655c94df` (PR nº 1 encore ouverte en brouillon et non fusionnée). `main` est à `9d739420088da9c29e49f487947a6b3685971902`. Aucun changement du prototype actif, aucune fusion ni aucun déploiement.

## Causes reproduites avant modification

- À 11 pt, une fiche fictive de 40 lignes reçoit un avertissement pendant la rédaction alors que l’ajustement automatique permet ensuite d’imprimer : l’estimation précède les configurations réellement essayées.
- À 160 lignes, le bouton n’appelle plus `window.print()`. La règle `#paper-host:has(.paper.overflowing) .paper` masque toutes les pages en média print, au profit d’un message demandant de synthétiser.
- La classe de dépassement change la hauteur des cadres dans l’aperçu. On mesure alors un autre objet que la page imprimable fixe. La mesure ancienne mêle hauteur entière (`clientHeight`), rectangles fractionnaires et seuils différents, puis déplace des blocs vers un verso multicolonne sans conserver la même géométrie entre tous les états.

## Comportement retenu

Le DOM de rédaction et les sauvegardes ne sont jamais réorganisés pour imprimer. Le moteur travaille sur des clones des composants existants : titre, référence, texte, champs d’analyse, annotations et identité visuelle.

Ordre des essais automatiques : une page standard ; une page aux espacements resserrés ; recto verso avec introduction/conclusion au verso ; transfert du dernier mouvement entier, puis des autres mouvements entiers en respectant leur ordre ; mêmes organisations avec espacements compacts puis ajustement modéré (10,5 pt au lieu de 11 et marges de 7,5 mm au lieu de 9). Un choix explicite de taille inférieure reste possible dans les options, comme auparavant.

En dernier recours, des pages supplémentaires sont construites. Un mouvement reste entier s’il peut tenir sur une nouvelle page. Un texte ou mouvement plus grand qu’une page est partagé par plages DOM, conservant texte, types de paragraphes, couleurs, annotations et rôles ; une coupure de mot est évitée lorsqu’un espace voisin est disponible. Un dernier secours laisse le navigateur paginer un flux visible, sans masquage ni découpe CSS.

Le nombre de mots ne décide jamais de l’impression. Le bouton imprime toujours, y compris au-delà de deux pages. Les tailles A4 paysage, les couleurs de Mission Bac Français, les accolades et les repères hérités de `9d73942` sont conservés ; l’ancienne logique bloquante est remplacée conformément au nouveau besoin. Le script d’import de la PR nº 1 est conservé à l’identique.

## Mesures et interface

Géométrie commune à l’aperçu et à l’impression : 297 × 210 mm, boîte bord incluse, cadres sans arrondis ajoutant de l’espace, marges explicites et colonnes mesurées après chaque réorganisation. Les contenus masqués à l’impression sont retirés des clones avant mesure. Les positions des champs et des lignes de texte sont contrôlées dans les véritables colonnes. La tolérance de 1,25 pixel absorbe les arrondis sous-pixel ; elle ne supprime pas les marges physiques.

Le bouton et l’aperçu attendent `document.fonts.ready`. `beforeprint` recalcule synchroniquement la mise en page, notamment pour Ctrl+P ; la fin du chargement des polices actualise un aperçu déjà ouvert.

La rédaction n’affiche plus d’estimation de dépassement. Les messages imprimables apparaissent uniquement dans l’aperçu. L’ajustement automatique est le comportement normal ; les préférences de disposition et la taille manuelle sont regroupées dans « Options d’impression ».

## Validation automatisée

Les fiches de test sont fictives. Les tests contrôlent le texte de chaque champ avant/après préparation, l’absence de contenu caché ou hors cadre, les annotations, accolades et numéros de ligne, la stabilité aperçu/média print et l’appel à l’impression, sans utiliser le profil du navigateur actif.

| Fiche | Résultat attendu |
|---|---|
| Texte et analyse courts | 1 page standard |
| Seuil d’espacement | 1 page compacte, sans réduction de caractères |
| Texte long, analyse courte | 2 pages |
| Texte court, analyse longue | 3 pages |
| Trois mouvements inégaux | 2 pages, dernier mouvement entier au verso |
| Deux mouvements déplacés | 2 pages, mouvements II puis III avant introduction/conclusion |
| Proche de la limite A4 | 2 pages, sans avertissement pendant la rédaction |
| Cas exceptionnel très long | 9 pages, contenu intégral |
| Poésie | 2 pages, vers et numérotation conservés |
| Théâtre | 2 pages, répliques et rôles conservés |

Chrome et Edge : génération de PDF, vérification du nombre et de la taille des pages ; extraction des marqueurs de contenu sans pertes ni doublons ; contrôle des positions des caractères dans les pages. Inspection visuelle des rendus, notamment du verso rééquilibré et des neuf pages du cas exceptionnel.

Firefox : mêmes contrôles de DOM, géométrie, média print et déclenchement du bouton. Playwright ne fournit pas la génération PDF pour Firefox ; son dialogue d’impression et l’impression physique restent à valider manuellement.

Import : les 20 contrôles de non-régression Word/PDF/TXT, annotations, glossaire simulé, sauvegarde et export/réimport JSON sont rejoués. Le test d’impression de cette suite déclenche désormais `beforeprint`, puisque la pagination n’est plus évaluée pendant la rédaction. Le test historique des 45/76 notions n’est pas modifié.

## Résultats du passage final

- 30/30 scénarios de mise en page : dix fiches dans Edge, Chrome et Firefox.
- 20 PDF générés par Chrome/Edge, 52 pages au total : compte, dimensions A4 paysage, marqueurs sans perte ni doublon et limites des caractères vérifiés.
- 20/20 contrôles d’import et de non-régression associés réussis.
- Suite existante : 20/21, avec le seul échec déjà présent sur main (76 notions pour 45 attendues). Le fichier de ce test est inchangé.
- Comparateur local : chargement réel des exemples standard, compact, dernier mouvement au verso, deux mouvements au verso et neuf pages vérifié. Géométrie A4 identique à 390 pixels de largeur d’écran ; les erreurs d’import JSON restent visibles après retour de l’aperçu.
- Diff sans erreur d’espaces ; script d’import de la PR nº 1 identique après normalisation CRLF/LF.

Aperçu de validation : http://127.0.0.1:4202/tests/fixtures/fiche-02-preview.html ; créateur : http://127.0.0.1:4202/construire-ma-fiche.html. Ces liens fonctionnent sur le PC local tant que le serveur dédié tourne. Le détail des essais est conservé dans fiche-02-tests.json.

## Rejouer les tests

Avec les dépendances de test Playwright et pdf-lib disponibles (par exemple via `NODE_PATH` vers le runtime fourni), et les navigateurs de test installés :

```powershell
$env:FICHE_PRINT_OUTPUT = 'chemin-vers-un-dossier-de-resultats'
node tests/fiche-print.browser.cjs
python tests/fiche-print-pdf.py $env:FICHE_PRINT_OUTPUT
```

`FICHE_BROWSERS` peut sélectionner `msedge,chrome,firefox`. Les requêtes autres que celles des fichiers locaux sont bloquées. Pour la suite d’import : Playwright, jszip et pdf-lib, `DOCX_TEST_FILE` pointant sur le Word privé et `FICHE_IMPORT_CACHE` sur le cache local des bibliothèques CDN, puis `node tests/fiche-import.browser.cjs`. Aucun document personnel ni bibliothèque téléchargée n’est versionné.

## Aperçu et limites

Le comparateur `tests/fixtures/fiche-02-preview.html` charge les dix copies JSON par le mécanisme de reprise de fiche existant. Il permet de choisir automatiquement une disposition ou de demander d’abord une ou deux pages. Un lien séparé ouvre le créateur pour tester un document personnel et l’impression physique. Un serveur local dédié doit servir ce worktree, sur une origine distincte des prototypes actifs.

Les essais automatiques ne valident pas les pilotes d’imprimante, les marges matérielles, le réglage de retournement du papier, les en-têtes ajoutés par le navigateur, ni les autres polices installées sur les postes élèves. Pour le recto verso physique, sélectionner A4 paysage, échelle 100 %, désactiver les en-têtes/pieds ajoutés par le navigateur et vérifier le bord de retournement sur une feuille d’essai. Les navigateurs peuvent ajouter une feuille si leurs réglages imposent une autre taille ou une autre échelle.

Les fiches très longues utilisent davantage de pages et peuvent partager un mouvement trop grand pour une page. Les numéros de ligne explicites des vers sont conservés ; les numéros visuels de prose sont recalculés selon la largeur imprimée et continuent d’une page à l’autre. Aucune fusion avant validation de l’enseignante, aucune publication du site par ce lot.

## FICHE-02F — Anomalie bloquante en production (15 décembre 2026)

Branche `fiche-02/impression-critique`, depuis `main` `bb2f581` (version servie aux élèves, fichiers identiques à l’octet). Non fusionnée, non publiée.

**Cas réel :** fiche *Candide* à peine commencée, 10 pages dans le PDF de l’enseignante, 13 dans la reproduction.

**Cause :** `fits()` comparait à la colonne les rectangles de texte, espaces compris. Dans un texte avec retours à la ligne automatiques, l’espace final de chaque ligne dépasse de 4 px (tolérance : 1,25 px). Toutes les mises en page étaient refusées, puis la pagination de secours s’arrêtait au premier retour à la ligne. Les fiches d’essai de décembre avaient des lignes courtes, sans ce retour automatique : elles ne pouvaient pas révéler le défaut.

**Corrections :**
- débordement horizontal évalué sur les seuls caractères visibles ;
- mouvements gardés au recto tant qu’un léger resserrement suffit (10,5 pt au minimum en automatique) ;
- introduction et conclusion jamais au recto dès que la fiche compte des mouvements et dépasse une page ;
- coupure entre deux idées plutôt qu’à l’intérieur ;
- verso équilibré sur deux colonnes ;
- ancienne règle concurrente du HTML retirée (hauteur forcée et contenu masqué à l’impression) ;
- un seul saut de page : le double saut créait une page blanche dans Firefox.

`js/fiche.js` et les clés de sauvegarde ne sont pas modifiés.

**Tests automatisés :** `fiche-print-reel` 36/36 (12 fiches, Edge, Chrome, Firefox ; la version publique échoue sur 11 des 12 dans Edge), `fiche-print` 30/30, `fiche-stockage` 4/4, `fiche-import` 20/20.

**PDF réellement générés :** Edge et Chrome, 12 fiches réelles et 10 fiches Codex chacun ; Firefox, 6 fiches (`tests/fiche-print-firefox-pdf.cjs`).

**Reste à vérifier :** Microsoft Print to PDF et impression physique recto verso.
