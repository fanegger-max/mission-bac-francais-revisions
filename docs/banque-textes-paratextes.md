# Références de la banque de textes

La banque contient 34 extraits. Chaque entrée expose `metadata` (auteur, titre de l’œuvre, titre de l’extrait, publication et localisation) et `paratext`, sa référence lisible commune. Les dates de rédaction et de première représentation sont distinctes de la publication. Pour Rimbaud, la date de publication concerne le poème, les manuscrits étant datés de 1870.

`data/paratextes-textes.json` conserve les notices lors de la synchronisation depuis WordPress. `scripts/sync-banque-textes.cjs` refuse un nouveau texte sans notice. Les contrôles se lancent avec `node --test tests/banque-textes.test.cjs`.

`locationStatus` distingue une localisation identifiée, une localisation sans objet et une localisation non fournie. L’extrait de *Cent millions d’années et un jour* ne possède pas de chapitre identifié dans la source : aucune numérotation n’est inventée.

Le 4 décembre 2026, les références visibles des 34 extraits ont été corrigées sur leurs 26 pages WordPress. Les shortcodes d’analyse existants sont conservés. Leurs données internes restent gérées par le plugin WordPress ; la banque utilise ses notices explicites pour éviter de reprendre l’auteur ou la date de la page qui héberge plusieurs œuvres. Le constructeur de fiches et le prototype enseignant lisent cette banque commune.

Principales corrections : Corbière pour *Le Crapaud*, Marivaux pour *Les Fausses Confidences*, Andrea pour *Cent millions d’années et un jour*, actes et scènes des trois passages de Musset, Cinquième Soir pour le second extrait de Fontenelle, distinction des premières publications et représentations pour Beaumarchais, Marivaux et Molière. Les sources bibliographiques complémentaires sont conservées dans chaque notice.

Les fiches et activités déjà enregistrées sont des copies modifiables : leur texte ne se remplace pas automatiquement. Charger à nouveau un texte de la banque permet de récupérer sa référence corrigée.
