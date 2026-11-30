# Audit technique global — 30 novembre 2026

## Contrôles exécutés sur le catalogue
- 51 modules, 436 questions, 165 activités.
- 8 à 15 questions par module ; aucun identifiant de module ou question dupliqué.
- Chaque question possède une réponse, trois leurres distincts et une correction.
- Tous les modules possèdent titre, objectif, synthèse et niveaux ; aucune activité sans titre ou identifiant, aucun doublon d'activité dans un module.
- 78 références documentaires, dont 77 marquées verified dans les données. Ce marquage ne constitue pas une vérification indépendante des URL.

## Lecture statique de application.js
- Sélection, recherche, filtres, mini-tests, sauvegarde locale, import/export, impression et partage par lien sont implémentés.
- Les mini-tests tirent cinq questions au hasard et remplacent le résultat précédent : pas d'historique durable ni de sélection adaptative.
- Le mode enseignant génère un lien ; il ne crée ni compte ni classe.
- La progression des activités est déclarative, distincte de la maîtrise.
- Les sauvegardes sont locales au navigateur ; aucune synchronisation serveur.

## Priorités
1. Historique par question, migration compatible des sauvegardes v1, priorité aux erreurs et questions non vues.
2. Tests automatisés du moteur adaptatif et tests navigateur (rechargement, import/export, impression, mobile).
3. Espace enseignant et classes : définir authentification, stockage, droits d'accès et protection des données des élèves avant déploiement.
4. Intégration WordPress et expérimentation.

Les tests navigateur et la disponibilité des liens externes n'ont pas été vérifiés dans cet audit. Aucun changement pédagogique ni fonctionnel n'a été effectué.
