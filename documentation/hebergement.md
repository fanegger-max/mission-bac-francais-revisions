# Hébergement portable

Application statique sans API, IA, dépendance externe ni compilation. Publier la racine du dépôt. Les chemins internes sont relatifs.

## GitHub Pages
Settings > Pages > Deploy from a branch > main > / (root).

## Cloudflare Pages
Connecter le dépôt GitHub à un projet Pages, sans framework ni commande de compilation, avec la racine comme dossier de sortie. Autre possibilité : téléverser une archive des fichiers statiques.

## Autre hébergeur
Copier les fichiers en conservant leur arborescence. Servir en HTTPS. Pour un test local, utiliser un serveur HTTP (python -m http.server 8000), et non file://.

## Migration
Conserver si possible le même sous-domaine HTTPS. Le stockage navigateur est lié à l'origine; prévoir export/import versionné des parcours avant migration. Ne jamais placer de secrets ni de données élèves dans le dépôt public.

## Vérifications avant publication
Chargement du catalogue, navigation mobile, sauvegarde et restauration, impression A4, fonctionnement sous un sous-chemin et à la racine. Les fonctionnalités de parcours et de sauvegarde restent à développer.
