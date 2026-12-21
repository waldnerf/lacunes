# Faucon — app Vercel (v0.1)

Un seul élève, pas de comptes. Trois routes :
- `/enfant` : consignes et énoncés du jour (aucune réponse, aucun texte de dictée envoyé au navigateur). L'enfant écrit sur papier.
- `/parent` (code d'accès) : corrigé du jour, encodage des erreurs (on touche seulement les erreurs), « Terminer le jour », export `resultats.json` (même schéma que l'ancien saisie.html, lu tel quel par `fr.py analyser`), import de la semaine suivante.
- `/suivi` : progrès de toutes les semaines (activité, réussite, domaines) ; les analyses n’apparaissent qu’avec le code parent.

## Déploiement
1. Créer un dépôt GitHub privé, y pousser ce dossier.
2. Vercel → Add New Project → importer le dépôt.
3. Vercel → Storage → Marketplace → Neon (région UE) : `DATABASE_URL` est ajoutée automatiquement.
4. Vercel → Settings → Environment Variables : `ACCESS_CODE` = code parent (obligatoire en production, sinon `/parent` reste fermé).
5. Redéployer. Ouvrir `/enfant` sur la tablette, `/parent` sur le téléphone du parent.

Sans `DATABASE_URL` : fichier local `.data/db.json` en développement, `/tmp` (volatil) sur Vercel.

## Développement
`npm install && npm run dev` (code parent par défaut : `dev`).

## Boucle hebdomadaire
Export `resultats.json` → Claude (analyse + génération) → import de la semaine suivante dans `/parent`.
