---
name: prochains-jours
description: Analyse la semaine du projet lacunes (contenu ET forme des exercices) et conçoit les prochains jours selon des dimensions fixes. Pour « analyse et planifie les prochains jours », « prépare les 4 prochains jours », « qu'est-ce qu'on travaille ensuite ».
---
# Prochains jours : analyser, proposer, construire

Trois étapes, avec un arrêt entre chacune. Rien n'est poussé ni importé sans l'accord du parent.

## 1. Analyser
1. Obtenir `resultats.json` (Parent › Corriger › « Exporter les résultats »).
2. `node .claude/skills/prochains-jours/scores.mjs <resultats.json> app/data/semaines/<S>.json app/data/semaines/<S>.noeuds.json`. Ne pas recalculer à la main. Si `ids_inconnus` n'est pas vide, ou si la semaine a été réimportée après qu'un jour a été fait (les réponses se rattachent alors aux mauvais exercices), le dire avant toute conclusion.
3. Écrire `quinzaines/<dossier>/bilan.md` avec toujours les mêmes parties : total et par jour ; **contenu** (sujet, score, mots ratés) ; **forme** (score par type d'exercice et par compétence R/C/P, volume) ; limites des données. Moins de 5 réponses : « pas assez vu ». Ne pas deviner la cause d'une erreur sans `ecrit`.

## 2. Proposer (tableau, puis attendre l'accord)
Une ligne par jour. Chaque dimension reçoit une décision et le chiffre qui la justifie.

| # | Dimension | Question | Règle par défaut |
|---|---|---|---|
| 1 | Périmètre | Qu'a-t-on vu en classe ? | Seulement `perimetre.json`. |
| 2 | Priorité | Quoi travailler ? | Les 3 lignes de « Mes progrès » les plus faibles (`par_ligne_mes_progres`, ≥5 réponses, sous 85 %). |
| 3 | Maintien | Qu'est-ce qui ne doit pas se perdre ? | Notions ≥85 % : environ 20 % du volume. |
| 4 | Compétence | Reconnaître, appliquer, écrire ? | Monter d'un cran : la majorité en écrire dès que reconnaître ≥85 %. |
| 5 | Type d'exercice | Sous quelle forme ? | Au moins 4 types par jour. QCM à 3 ou 4 choix, ou pas de QCM. Séries courtes pour les verbes acquis. |
| 6 | Nouveauté | Quelle forme jamais essayée ? | Une au plus par série de jours, proposée et approuvée avant d'être construite. |
| 7 | Difficulté | Avec quelle aide ? | Exemple puis aide, puis sans aide. Viser 70 à 85 % de réussite. |
| 8 | Mélange | Faut-il choisir la règle ? | À partir du 2e jour, au moins 3 groupes verbaux par jour et des cas proches ensemble. |
| 9 | Reprise espacée | Quand revoir les ratés ? | Le lendemain, puis 2 à 3 jours après. Dernier jour : mélange de tous les ratés. |
| 10 | Volume | Combien ? | Environ 45 exercices, 25 minutes. Un objectif écrit par jour, qui n’annonce ni les règles ni les mots à venir (titres compris). |
| 11 | Dictées | Quels mots ? | Une dictée de 10 mots et une de 8 phrases, avec **seulement des mots des exercices du jour**, dont les ratés. |
| 14 | Variété | Les mots changent-ils d’un jour à l’autre ? | Au moins 60 % de mots jamais vus (jours et semaines d’avant) chaque jour ; les verbes et les règles peuvent revenir, pas les phrases. |
| 12 | Correction | Quel retour ? | Après chaque activité ; refaire les ratés ; noter « il a écrit ». |
| 13 | Pièges | Quelle confusion viser ? | Un drill ciblé par jour (ex. « ent » partie du mot : parent, dent, vent). |

## 3. Construire (après accord)
- Créer une **nouvelle semaine** (`Q02`, `Q03`…) avec sa `date_debut` et `jours` numérotés à partir de 1 ; ne pas ajouter de jours à la semaine en cours. « Mes progrès » compare alors les semaines entre elles.
- Mettre `noeud` **dans chaque item** (un identifiant de `app/data/taxonomie.json`) : le site importé ne lit pas un fichier de nœuds séparé. Un nœud hors des lignes de `app/data/rangees.json` n'apparaît pas dans la grille.
- Séries (C-TAB) : `verbe` et `personne` ; phrases à trous et QCM de conjugaison : `aide` = l'infinitif. Sans cela la réponse manque dans la grille verbe × personne.
- Ne jamais modifier un jour déjà commencé : vérifier sur le site avant d'écrire.
- Types disponibles : C-TAB, C-TROU, R-QCM, R-ID, R-ERR (une phrase, un seul mot mal écrit, `reponses` = le mot corrigé), P-REEC, P-DICT, PHONO (`audio:true`). Tout autre format demande un développement du site.
- Chaque item : `id`, `competence`, `format`, `type`, `reponses`, `noeud` ; même nœud dans `<S>.noeuds.json`. Conserver les fins de ligne et la mise en forme des JSON. Copier vers `quinzaines/<dossier>/items.json` et `items.noeuds.json`.
- Contrôler : identifiants uniques ; mots des dictées présents dans les exercices du jour ; `node .claude/skills/prochains-jours/mots.mjs <nouvelle semaine> <semaines précédentes>` sans alerte ; `npm run build` dans `app/`.
- Pour une quinzaine complète avec PDF, utiliser `francais-quinzaine` en lui donnant le tableau approuvé.
- Interface : noir et blanc, aucun emoji.
- Demander avant de pousser sur `main` et d'importer (`/parent` › « Importer la semaine suivante » ; le code est saisi par le parent).

## Règles
Français, concret, sans prénom, aucun diagnostic. Chaque affirmation s'appuie sur un chiffre ou une erreur réelle.
