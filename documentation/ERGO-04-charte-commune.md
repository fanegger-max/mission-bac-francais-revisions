# ERGO-04 : charte graphique commune

**État au 16 décembre 2026 : direction graphique validée par l'enseignante (lot 1) ; charte intégrée au moteur sur la branche `ergo/04-harmonisation-graphique` (lot 2). Rien n'est installé. Toute installation au laboratoire demande une validation distincte.**

Référence graphique : espace enseignant V55 (`codex/prof-consolidation-02`, `f1073f2`), consulté en lecture seule.
Base fonctionnelle : moteur `ergo/recette-lot1` (`e8df356`), avec les pages d'impression de FICHE-02F pour l'aperçu. Ne pas partir de `main` : cette branche ne contient pas la refonte consolidée.

## 1. Constat

| Page principale du moteur | Aujourd'hui |
|---|---|
| Couleurs distinctes | 238 |
| Arrondis différents | 17 |
| Tailles de texte | 44 |
| Blocs de style dans `index.html` | 16, plus 6 feuilles |

La douceur de V55 ne vient pas seulement des couleurs. Elle tient à un fond ivoire, des aplats sans cadre dans le cadre, des pictogrammes dessinés d'un même trait, une seule police, peu d'arrondis différents et peu de boutons foncés.

## 2. Charte proposée

Les valeurs sont dans la partie 1 de `css/harmonie-commune.css`. Les composants et les écrans lisent ces variables et n'écrivent aucune couleur eux-mêmes.

| Élément | Règle |
|---|---|
| Fond et texte | Ivoire `#f5f6f2`, ardoise `#2f4858`, texte secondaire `#4c626e` |
| Bouton principal | Bleu `#405c76`, réservé à l'action principale |
| Bouton secondaire | Blanc, trait fin |
| Arrondis | Cadre 20, carte 16, bouton 11, pastille |
| Espacements | 6, 10, 16, 22 |
| Texte | Six tailles, une seule famille |
| Largeur | 1180 px pour tous les blocs |
| Pictogrammes | Trait ardoise et aplat pastel, comme dans V55 |

## 3. Éléments conservés

- Les fonds des cinq espaces : séances, missions, tableau de bord, fiches, trophées.
- Les couleurs des indicateurs, des notions à retravailler ou maîtrisées, et des types de travail.
- Les séries bleue, verte et violette, les étoiles, les questions, les aides, les corrections et les barèmes.
- Le gris-bleu neutre des en-têtes (`#E9EEF3`) et le guide de bienvenue, avec ses pictogrammes et ses cinq cadres.
- L'avatar permanent et ses dimensions.
- Le menu en haut. Le menu latéral de V55 répond à un autre usage.

Comptes, sécurité, V7, PERSIST et données pédagogiques : aucun fichier modifié.

## 4. Vérifications du lot 1

Faites sur le vrai moteur assemblé, hors laboratoire, avec un élève fictif, dans Edge.

- Accueil, tableau de bord, notions, séance, fiches et options : mêmes commandes avant et après, à 1280 et 390 px. Seul écart : les symboles « Aa » et « Ab » deviennent des pictogrammes.
- Aucun débordement horizontal sur ces six écrans, de 320 à 1920 px.
- Textes de ces six écrans : aucun contraste relevé sous le seuil (4,5, ou 3 pour les grands textes). Dix textes étaient en dessous avant.
- Mode concentration et partage d'écran : fonctionnent dans les deux versions.
- Contour de navigation au clavier : visible.

Non vérifié : recette automatique de l'infrastructure avec la nouvelle feuille, autres navigateurs, vrai téléphone, lecteur d'écran, impression. Catalogue par recherche, mini-tests, lexique, trophées, créateur d'avatar, connexion et pages annexes ne sont pas encore harmonisés ni contrôlés en détail.

## 5. Défauts déjà présents dans le moteur

- Plein écran : bandes noires autour du travail. Corrigé dans la proposition.
- Médaille « Main à la pâte » noire : ni couleur ni dessin prévus pour ce trophée (`medal`, clé `series`). Corrigé au lot 2 : crayon sur fond bleu-vert.
- « 1 notions » dans le catalogue. Corrigé au lot 2.
- Le message de trophée peut recouvrir des boutons. Non corrigé.

## 6. Décisions

| Décision | État |
|---|---|
| V55 comme référence graphique commune | Demandée par l'enseignante |
| Cinq univers, séries, étoiles, avatar, guide, indicateurs conservés | Demandée par l'enseignante |
| FICHE-02 prioritaire | Demandée par l'enseignante |
| Fond ivoire et charte du § 2 | Direction validée le 16/12/2026 |
| Accueil en deux colonnes sur ordinateur | Direction validée le 16/12/2026 |
| Pictogrammes V55 dans le menu et les domaines | Direction validée le 16/12/2026 |
| Série d'exercice : en-tête à la couleur de la série, moins de cadres | Direction validée le 16/12/2026 |

## 7. Lot 2 : intégration au moteur

| Fichier | Changement |
|---|---|
| `index.html` | Les 16 blocs de style sont supprimés ; une seule feuille, `css/harmonie-commune.css`, les remplace |
| `css/harmonie-commune.css` | Reprend une seule fois les dispositions encore utiles ; aucune couleur hors des variables |
| `js/harmonie-icones.js` | Les pictogrammes sont posés à la création des éléments ; la page n'est plus observée |
| `js/exercices-interactifs.js` | L'habillage des séries est ajouté après la source validée, qui reste intacte |
| `js/application-memorisation-20261201.js`, `js/parcours-workspace.js` | Appels aux pictogrammes, médaille et singulier |

Les feuilles plus anciennes (`style.css`, `ambiance-20261201.css`, `parcours-workspace.css`, `avatar.css`) restent en place : elles portent encore la structure du moteur. Leur nettoyage accompagnera les lots suivants.

### Vérifications du lot 2

Version assemblée avec l'outil officiel de l'infrastructure, dans une copie jetable où seule l'épingle du moteur a été recalculée.

- Comparaison avec l'aperçu validé : 18 écrans ou états, à 1280 et 390 px, plus l'impression. Écarts limités à des nuances voisines, à quelques arrondis et à la ligne « Mission Bac Français » de l'en-tête, passée de 11,8 à 12,8 px parce que la recette la jugeait trop petite.
- Douze suites de tests de l'infrastructure, avant et après : mêmes résultats. Huit passent. Les quatre autres échouaient déjà avant ce chantier, sur les mêmes contrôles :
  - `recette-lot1-bandeau-menus` : `folded_avatar_out_of_keyboard_reach` ;
  - `ergo-02a-affichage` : `engine_account_in_header_phone`, `engine_account_in_header_desktop`, `annex_bar_at_top_on_all_pages_both_sizes`, `annex_bar_identical_look` ;
  - `persist-01-engine` : `second_device_alerted` ;
  - `persist-01-p5b-annex` : `engine_links_go_through_account_route`.
- Tests du dépôt moteur : mêmes résultats avant et après ; `parcours-workspace.test.cjs` échouait déjà.

`js/experimental/navigation/workspace-checks.mjs`, qui n'est appelé nulle part, cherche encore les anciens blocs `nav-05`. Il était déjà périmé.

### Pour une future installation

L'infrastructure épingle le moteur fichier par fichier (`documentation/ERGO-02-engine-source.json`). Il faudra y mettre à jour l'épingle et y ajouter `css/harmonie-commune.css` et `js/harmonie-icones.js`. Ce dépôt n'a pas été modifié.

## 8. Lot 3 : intégration au moteur

État : aperçus validés le 16/12/2026, puis intégrés. Aucun fichier JavaScript ni aucune page n'a changé.

| Fichier | Changement |
|---|---|
| `css/harmonie-commune.css` | Les règles sont fondues dans les composants et les écrans existants ; aucune couleur hors des variables |
| `css/lexique-harmonise.css` | Page « Je travaille mon lexique » seulement ; les trois pages de vocabulaire des œuvres attendent le lot 4 |

| Écran | Changement |
|---|---|
| Recherche | Champ et niveau scolaire côte à côte, l'un sous l'autre sur téléphone |
| Parcours | Notions à ordonner en lignes douces ; noms entiers sur téléphone |
| Cours | « Je révise » en bleu, la couleur du cours ; une carte par question |
| Mini-test | Un seul bouton foncé ; réponse choisie en gris-bleu, et non plus en vert |
| Bilan de parcours | « Continuer » en blanc ; indicateurs inchangés |
| Lexique | En-tête commun ; domaines en cartes vertes, couleur de l'entraînement |
| Fiches | Une commande foncée ; tableau allégé ; indice et réponse sous la question sur téléphone |
| Trophées | Deux rangées de cinq sur ordinateur |

Les missions figurent sur l'accueil : elles ont été harmonisées avec lui au lot 1.

### Vérifications du lot 3

Version assemblée avec l'outil officiel de l'infrastructure, dans une copie jetable.

- Comparaison avec les aperçus validés : 28 écrans ou états, à 1280 et 390 px, plus l'impression. Seul écart : l'arrondi des réponses du mini-test passe de 10 à 12 px, comme celui des questions du cours.
- Mêmes commandes qu'avant sur les huit écrans ; contraste d'au moins 4,5 pour le texte courant ; aucun débordement horizontal de 320 à 1920 px ; impression des fiches inchangée.
- Douze suites de l'infrastructure : huit passent ; les quatre autres échouent sur les mêmes contrôles qu'au § 7. `ergo-03-2-tableau-de-bord` a dépassé un délai lors d'un passage où d'autres contrôles tournaient en même temps ; relancée seule deux fois, elle passe (38 sur 38).
- Non testé : téléphone réel, navigateurs autres qu'Edge.

### Pour une future installation

En plus du § 7 : `css/lexique-harmonise.css` a changé, mais son lien porte toujours `?v=1` dans l'outil d'assemblage de l'infrastructure. Il faudra augmenter ce numéro pour que les navigateurs ne gardent pas l'ancienne version.

## 9. Lot 4 : intégration au moteur

Validé le 17/12/2026, hors pages de connexion et de compte.

- `css/harmonie-commune.css` : créateur d'avatar et page Options, dans les sections existantes.
- `css/harmonie-annexes.css` : nouvelle feuille, unique pour les 26 pages annexes (parcours d'œuvre, vocabulaire, lectures guidées). Elle reprend les valeurs de la charte, que ces pages ne chargent pas.
- Dans chacune de ces pages, une seule ligne change : le lien vers la feuille. Contenus et scripts inchangés. `lecture-guidee-rimbaud-nature.html` garde dans Git ses fins de ligne LF.

| Écran | Décision |
|---|---|
| Avatar | Choix sur toute la largeur ; choix retenu en gris-bleu ; boutons alignés sur téléphone |
| Options | Commandes réunies dans une carte, un seul bouton foncé |
| Parcours d'œuvre | En-tête commun ; un seul bouton foncé ; réponses du mini-test l'une sous l'autre ; fiches comme dans le moteur |
| Vocabulaire des œuvres | Même présentation que le lexique |
| Lectures guidées | Cours en bleu, questionnaire en vert ; titres colorés du cours conservés |

`construire-ma-fiche.html` (FICHE-02) n'est pas modifiée.

### Pages de connexion et de compte : non intégrées

Elles appartiennent au dépôt de l'infrastructure. La présentation proposée est conservée dans `documentation/ergo-04-lot4/compte-lot4.css`. Son intégration demande une modification séparée, limitée au texte du bloc `<style>`, et un accord explicite.

### Vérifications du lot 4

Version assemblée avec l'outil officiel de l'infrastructure, dans une copie jetable où les deux épingles (moteur et pages annexes) sont recalculées.

- Comparaison avec les aperçus validés, sur tous les écrans du moteur et les 28 pages annexes, à 1280 et 390 px et à l'impression : aucun écart de style. Les écrans des lots 1 à 3 et FICHE-02 n'ont pas bougé.
- Mêmes commandes qu'avant ; contraste d'au moins 4,5 pour le texte courant ; aucun débordement horizontal de 320 à 1920 px ; impression des pages annexes identique à celle du moteur d'origine.
- Gestes essayés : avatar enregistré, mini-test répondu, trois modes de lecture, correction de vocabulaire.
- Douze suites de l'infrastructure : huit passent ; les quatre autres échouent sur les mêmes contrôles qu'au § 7. Tests du moteur : trois passent ; `parcours-workspace.test.cjs` échouait déjà avant le projet.
- Non testé : téléphone réel, navigateurs autres qu'Edge.

### Pour une future installation

En plus des § 7 et 8 : l'outil d'assemblage prend les pages annexes dans `main`, à un commit épinglé (`documentation/PERSIST-01-P5-annex-source.json` de l'infrastructure), et non dans cette branche. Pour que leur harmonisation apparaisse, il faudra reporter ces 26 pages sur `main`, puis avancer l'épingle jusqu'à ce commit. **Ne pas faire pointer cette épingle vers la présente branche** : ses fichiers FICHE-02 (`construire-ma-fiche.html`, `css/fiche-print.css`, `js/fiche.js`) sont plus anciens que ceux de `main` (FICHE-02E et 02F), et les corrections de pagination seraient perdues. Sans ce report, elles garderont leur ancienne apparence, sans autre effet.

## 10. Suite

1. Pages de connexion et de compte : accord explicite, puis modification séparée dans l'infrastructure.
2. Chaque lot est présenté en aperçus avant/après, puis validé.
3. Avant installation : compatibilité avec la dernière référence consolidée et FICHE-02, recette de l'infrastructure, validation personnelle de l'enseignante.
