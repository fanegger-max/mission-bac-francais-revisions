# ERGO-04 : charte graphique commune

**État au 16 décembre 2026 : direction graphique validée par l'enseignante sur les aperçus du lot 1. Ni généralisée, ni installée. Toute installation au laboratoire demande une validation distincte.**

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
- Le guide de bienvenue, avec ses pictogrammes et ses cinq cadres.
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
- Médaille « Main à la pâte » noire : ni couleur ni dessin prévus pour ce trophée (`medal`, clé `series`). Non corrigé.
- « 1 notions » au singulier. Non corrigé.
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

## 7. Généralisation, après validation

1. Remplacer les blocs `ergo-01c` à `nav-05f` d'`index.html` par la charte, au lieu de la superposer. L'aperçu la superpose seulement pour permettre la comparaison.
2. Poser les pictogrammes à la création des boutons, puis retirer l'observateur de `js/harmonie-icones.js`.
3. Ajouter `css/harmonie-exercices.css` à l'ouverture de la fenêtre d'exercice, sans modifier les sources des exercices.
4. Harmoniser les écrans restants par petits lots, chacun avec un aperçu avant/après.
5. Avant toute installation : vérifier la compatibilité avec la dernière référence consolidée et FICHE-02, puis passer la recette de l'infrastructure. `recette-lot1-charte-avatar-test.cjs` attend d'anciennes teintes neutres et devra être adapté.
