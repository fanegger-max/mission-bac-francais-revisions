# Maintenance
Le moteur JavaScript est indépendant des données pédagogiques. Le catalogue JSON versionné référence les modules à venir. Chaque notion devra avoir un identifiant stable, un niveau, des objectifs, des ressources vérifiées, une synthèse et des questions corrigées. Les réponses et corrections sont publiques : outil de révision, non dispositif d'examen sécurisé. Ne pas renommer les identifiants sans migration. Aucun compte élève ni collecte de données prévue.

## Vocabulaire — corrections préparées le 3 décembre 2026

- Les 92 QCM des cinq compétences disposent d'une explication pour chacun de leurs choix. Les réponses alternatives acceptées sont conservées.
- Pour les 27 questions de compréhension concernées, le niveau intermédiaire sépare la rédaction personnelle, la vérification du sens et la comparaison avec la correction détaillée. Le QCM ne prétend pas évaluer la rédaction libre.
- Une vérification incorrecte empêche de déclarer une réussite. Une nouvelle tentative après une erreur compte comme une réussite avec aide. Modifier la réponse rédigée invalide sa comparaison précédente.
- Dans les exercices de précision rédactionnelle guidés, le résultat du choix lexical est explicitement distingué de la reformulation à comparer au modèle.
- Les explications d'émancipation, de contrainte et de conformisme sont développées avec des confusions concrètes.

Vérifications : `node --check js/vocabulaire-rimbaud.js` et `node --test tests/vocabulaire.test.cjs`. Les six tests couvrent les données des 92 QCM, le rendu des 165 variantes dans un DOM simulé, le passage sans bilan, une réponse incorrecte, une nouvelle tentative et la comparaison obligatoire. Le rendu simulé ne constitue pas une relecture pédagogique ni une vérification visuelle exhaustive.

Aperçu local : lancer `node scripts/preview.cjs`, puis ouvrir `http://127.0.0.1:4173/`. Vérification effectuée dans un navigateur sur le premier exercice intermédiaire, avec une réponse incorrecte sur l'émancipation et affichage de sa correction.

Avant de considérer le moteur entier comme finalisé : relire les réponses rédigées et les critères des autres compétences, examiner les distracteurs proches ou ambigus, contrôler le mobile et les autres modules du parcours. Ces modifications concernent le vocabulaire ; elles ne constituent pas une validation des 436 questions du catalogue général. La copie de travail locale n'est pas automatiquement publiée sur GitHub Pages.

## Présentation du parcours — 3 décembre 2026

`js/parcours-workspace.js` présente les notions dans une navigation latérale sur ordinateur, puis horizontale sur mobile. Une seule notion et une seule activité sont affichées à la fois. Les étapes restent accessibles librement ; passer à la suivante ne valide pas automatiquement l'activité. Le bilan est disponible à la demande.

Le moteur conserve les identifiants des activités, les résultats des mini-tests et le format des sauvegardes. La dernière notion et la dernière étape consultées sont mémorisées séparément dans `mission-bac-francais-navigation-v1`. Les réponses de reformulation restent dans le DOM pendant la séance et sont conservées lors des changements d'étape, de question et de notion ; elles ne sont pas sauvegardées au rechargement. Une modification de la sélection reconstruit le parcours.

Contrôles : `node --test tests/*.test.cjs` (11 tests), dont le montage des 51 modules, la navigation entre activités et notions, la conservation de la saisie et la mise à jour des activités. Contrôle navigateur effectué sur le sonnet, sur ordinateur et à une largeur de téléphone de 390 pixels, sans débordement horizontal de la page. L'interface a été testée avec le cours, la vidéo, la reformulation et l'accès au mini-test. Le contenu des ressources externes n'a pas été modifié.

Généralisation : les 44 notions de grammaire, de méthode, d'histoire littéraire et de notions littéraires utilisent les étapes. Les sept entrées de la catégorie « Œuvres au programme » en sont exclues : Rimbaud conserve son accès au parcours dédié ; les autres œuvres conservent leur présentation avec leurs ressources, leurs activités et leur évaluation. Les pages de lecture guidée des œuvres restent inchangées. Le test supplémentaire vérifie cette distinction sur l'ensemble du catalogue, y compris « La présentation de l’œuvre », qui reste une méthode. Douze tests passent au total.

## Séquences courtes et parcours d’œuvres — ajustements suivants

La versification est découpée en sept parties et les figures de style en quatre familles. Le champ facultatif `learningParts` du catalogue fournit les liens de cours et les identifiants de deux ou trois questions ciblées par partie. Chaque séquence propose le cours puis ses questions corrigées. Le mini-test général couvre plusieurs parties, avant la reprise finale « De mémoire ». L'ancien bilan externe de versification reste accessible en complément facultatif.

Les réponses aux exercices courts et leur réalisation sont enregistrées dans la navigation locale, indépendamment de l'historique évalué des mini-tests. Elles n'alimentent pas les indicateurs de maîtrise. Les groupes d'activités historiques sont cochés quand leurs parties sont terminées. L'export général conserve les activités regroupées mais ne contient pas les réponses détaillées aux exercices courts. Une modification des questions invalide les réponses courtes correspondantes.

La demande suivante étend le modèle de parcours de Rimbaud aux six autres œuvres. `oeuvres-config.js` organise leurs questions existantes en trois thèmes par œuvre ; `parcours-oeuvres.html?oeuvre=<identifiant>` propose cours, mini-test, fiche question/indice/correction, choix des thèmes, impression, sauvegarde propre à l'œuvre, import/export et défi final de cinq questions. Les huit questions disponibles par œuvre sont réutilisées sans inventer une banque aussi fournie que celle de Rimbaud. Les dix lectures guidées de Fontenelle restent accessibles en complément. Pour Pot-Bouille, l'interface indique de reprendre ses notes puisque le catalogue ne fournit pas de cours sur l'œuvre.

La page et les données de Rimbaud restent inchangées. Le tableau de bord prend désormais en compte les autres parcours d'œuvres ; le calcul de progression de Rimbaud utilise les tailles réelles de ses tests et le seuil de 80 % du parcours existant. Les anciennes activités générales restent dans la sauvegarde, sans être converties automatiquement en thèmes validés.

Validation : dix-sept tests passent, dont les séquences de deux ou trois questions, l'ordre mini-test puis mémoire, la sauvegarde des exercices courts, la diversité du test général, les six parcours d'œuvres et leur progression isolée. Vérification navigateur de la versification et de Fontenelle. Les modifications restent locales.

## Lectures en écran partagé pour les autres œuvres

`lecture-guidee-oeuvre.html?oeuvre=<id>&theme=<id>` affiche le cours intégré à gauche et les questions rédigées, corrections, sauvegarde locale et impressions à droite. Les modes Cours / Questionnaire / Écran partagé sont disponibles ; sur petit écran les panneaux sont empilés comme dans les lectures existantes de Fontenelle. Les fiches spécifiques de Rimbaud et Fontenelle restent utilisées.

Les quatre cours publics de Louise Labé, Musset, Sarraute et Thérèse Raquin ont été récupérés le 3 décembre 2026 dans `data/lectures-oeuvres/`. `node scripts/sync-cours.cjs` actualise ces copies à partir du site ; il retire les scripts, iframes et attributs non autorisés. Le sommaire de la colonne permet de rejoindre une partie du cours complet. Les réponses et les notes sont stockées séparément pour chaque œuvre et chaque thème. Pot-Bouille propose des notes personnelles à gauche en l'absence de cours fourni ; ce n'est pas présenté comme un cours rédigé.

Vérification dans le navigateur des cinq nouvelles lectures, des deux colonnes sur grand écran, du chargement des cours et de l'ouverture d'une correction. Dix-huit tests couvrent les parcours et la présence des cours intégrés. Les copies locales n'actualisent pas automatiquement le site public.
