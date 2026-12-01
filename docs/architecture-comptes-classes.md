# Lot 13A — Architecture des comptes et classes (proposition)
Statut : conception, aucun service de production ni compte réel activé.

## Principes
Conserver le catalogue JSON public et le mode anonyme local. Le mode connecté utilise une API HTTPS et une base privée, jamais GitHub ni le catalogue pour les données personnelles. Le choix du fournisseur et de l'hébergement reste à valider.

## Modèle logique
- accounts : identifiant opaque, identité de connexion gérée par un fournisseur d'authentification, pseudonyme, statut. Rôle enseignant accordé côté serveur après vérification ; aucun rôle auto-attribuable.
- classes : identifiant, propriétaire enseignant, libellé, état, dates.
- invitations : classe, empreinte du code aléatoire, expiration, révocation ; limitation des tentatives. Le code autorise une demande d'adhésion, pas la lecture des résultats.
- memberships : classe, élève, statut (pending/active/revoked), dates ; unicité classe/élève ; validation par enseignant.
- assignments : classe, auteur, titre, identifiants stables de modules, échéance facultative, version ; destinataires explicites ou classe entière.
- assignment_recipients : attribution, adhésion ; vérifier la cohérence de classe.
- progress : élève, identifiant stable de question, version, dernier résultat, date, nombre de tentatives, prochaine révision ; unicité élève/question/version.
- activity_progress : élève, module, activité, état et date.
- class_reports : projection limitée aux résultats des parcours attribués, pas aux révisions privées.

## Autorisations
Refus par défaut. Élève : ses propres données, ses classes actives et ses attributions. Enseignant vérifié : ses classes, adhésions et résultats liés aux attributions de ses classes uniquement. Aucun accès transversal. Contrôles serveur sur chaque requête, tests d'isolation entre classes et comptes. Codes révocables et expirables ; aucune donnée personnelle dans les URL, journaux ou dépôts publics.
Authentification via solution éprouvée, pas de mots de passe stockés par l'application ; protection des sessions, limitation des requêtes, validation des entrées.

## Migration et synchronisation
Mode libre inchangé. Import local volontaire après connexion avec aperçu et confirmation ; aucune association automatique sur appareil partagé. Identifiants de questions conservés, version en cas de changement substantiel. Synchronisation idempotente et gestion des conflits ; ne pas effacer le local avant confirmation serveur. Déconnexion : retirer les données connectées du navigateur partagé.

## Protection des mineurs
Minimiser les données (pas de date de naissance, adresse, téléphone ni nom complet par défaut). Choisir les modalités d'identification et de récupération avec l'établissement ; pseudonyme non synonyme d'anonymat. Définir responsable de traitement, base légale, information adaptée, durées de conservation, export/suppression, hébergement et sous-traitants, procédure d'incident ; validation DPO avant pilote réel. Ne pas imposer de consentement comme base légale sans analyse.

## Lots suivants
13B : choix de l'hébergement/authentification, schéma et politiques d'accès.
13C : comptes et sessions ; 13D : classes et invitations ; 13E : adhésions et attributions ; 13F : synchronisation et tests ; 14 : suivi et révisions espacées.
Critères avant mise en production : tests d'accès négatifs, récupération, révocation, suppression, isolation, migration, accessibilité et validation sur navigateur. Utiliser uniquement des comptes fictifs avant validation.
