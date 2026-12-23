---
name: grade-learning-progress
description: Analyse hebdomadaire des progrès de l'enfant en français (projet lacunes, 4e primaire FWB) à partir de resultats.json exporté du site ; produit analyse.json à importer dans l'onglet Bilan. Commande /grade-learning-progress, ou « analyse la semaine », « voici les résultats ».
---

# grade-learning-progress — analyse hebdomadaire

La **notation simple est faite automatiquement par le site** (score total, par branche, par thème, points forts et lacunes, calculés en direct à chaque correction). Ce skill ne la refait pas. Il apporte ce que le site ne sait pas faire : **interpréter** les erreurs, **diagnostiquer** le profil de chaque lacune et **proposer la suite**, puis déposer le résultat dans `analyse.json`, que le parent importe sur le site (il s'affiche dans l'onglet Bilan).

Source de vérité : `claude/SPEC.md` et `claude/SPEC-addendum-v1.7.md` dans le Projet « support-francais ». En cas de doute, les lire.

## Entrées
- `resultats.json` : exporté par le parent depuis le site (Parent › Corriger › « Exporter les résultats »). Si le parent n'a pas précisé où il est, le chercher dans le dossier `lacunes/` connecté (puis Téléchargements) ; sinon le demander.
- Le dossier de la semaine, ex. `lacunes/quinzaines/Q00-diagnostic/` (contient `items.json` et `items.noeuds.json`).
- `lacunes/referentiel/` : `taxonomie.json` (hiérarchie de notation), `perimetre.json` (ce qui est vu en classe), `competences.json`.

Si des jours ne sont pas corrigés (items sans `etat`), faire l'analyse sur ce qui est corrigé et le dire en une ligne dans `resume`.

## Étapes
1. **Localiser et préparer.** Travailler sur une copie : `lacunes/` si le shell de l'ordinateur est disponible (`device_bash`), sinon copier dans l'espace de travail `scripts/`, `referentiel/`, `etat/` et le dossier de la semaine. Placer `resultats.json` dans le dossier de la semaine.
2. **Contrôler.** `python3 scripts/fr.py analyser quinzaines/<semaine>` : valide le schéma et la complétude, met à jour `etat/etat.json`, `historique.json`, `leitner.json`. S'il s'arrête sur une erreur, la rapporter telle quelle.
3. **Arbre des scores.** `python3 scripts/noeuds.py score quinzaines/<semaine>/items.json quinzaines/<semaine>/resultats.json` : même hiérarchie et mêmes chiffres que le site (branche › thème › sous-thème, `vu_en_classe`, `j` réussis sur `n`). Ne jamais recalculer autrement.
4. **Lire les erreurs, mot par mot.** Le site permet de marquer faux n'importe quel mot d'une dictée ou d'une réécriture : `resultats.json` contient alors, en plus de `items`, une liste `mots_libres` (`mot` attendu, `contexte` = la phrase, `ecrit` facultatif). Ces mots comptent comme erreurs sous `S.PHONO` dans le site (ajoutés au score de ce nœud : `noeuds.py` ne les connaît pas, les ajouter à la main comme faux). Fonder le diagnostic sur ces mots précis : les citer dans `commentaire`, repérer ceux qui reviennent et leur type d'erreur. Pour chaque item faux, utiliser `ecrit` (ce que l'enfant a écrit) quand il existe et classer l'erreur (SPEC §5.3) : E-HOM, E-NB, E-GR, E-SV, E-TERM, E-RAD, E-AUX, E-POS, E-MUET, E-USU, E-PHON. Compter la part de chaque type.
5. **Profil de chaque lacune** (SPEC §5.2), sur les nœuds feuilles vus en classe avec au moins 2 exercices corrigés et moins de 60 % de réussite : `REGLE` (Choisir et Compléter faibles), `FORMES` (Choisir correct, Compléter faible), `AUTO` (Choisir correct, Écrire faible), `FRAGILE` (autres cas). Utiliser les scores par format (R, C, P) du nœud.
6. **Écrire `analyse.json`** (schéma ci-dessous) dans le dossier de la semaine.
7. **Rendre compte** au parent en 4 lignes maximum : progrès, 2 ou 3 priorités, alerte éventuelle, et où importer le fichier (site › Parent › Corriger › « Importer l'analyse de la semaine (Claude) »). La génération de la semaine suivante est un autre skill (`francais-quinzaine`) : l'indiquer, ne pas la lancer sans demande.

## Schéma de `analyse.json`
```json
{
  "semaine": "Q00",
  "genere_le": "2026-12-14",
  "resume": "2 ou 3 phrases pour le parent : ce qui va bien, ce qui coince.",
  "noeuds": {
    "V.PRES.INST": { "commentaire": "Ce qui se passe, avec un exemple d'erreur.", "profil": "FORMES", "action": "Une action concrète de 5 minutes par jour." }
  },
  "erreurs": [ { "code": "E-HOM", "libelle": "homophone confondu", "part": 0.35 } ],
  "plan": { "focus": ["V.PRES.INST", "H.ET"], "maintien": ["V.PRES.ER"], "notes": "une phrase" },
  "alertes": []
}
```
- Les clés de `noeuds`, `plan.focus` et `plan.maintien` sont des **identifiants de `taxonomie.json`** (ex. `V.PRES.CG`, `H.ET`, `G.SV`), jamais des libellés.
- `plan.focus` : 3 nœuds au maximum, dont 2 au plus de la même branche. `plan.maintien` : nœuds acquis (au moins 85 %) à revoir en fin de semaine.
- `alertes` : texte clair. Alerte orthophoniste (SPEC §5.3) seulement si E-PHON représente au moins 15 % des erreurs sur 2 semaines, ou si le test des sons (`S.PHONO`) donne moins de 6 sur 8 : formuler comme conseil de bilan, jamais comme diagnostic.
- Un exemple complet figure dans `lacunes/referentiel/analyse.exemple.json`.

## Règles
1. **Périmètre = ce qui est vu en classe.** Ne citer, ne recommander et ne planifier que des nœuds où `vu_en_classe` est vrai (`referentiel/perimetre.json`). Aucun futur, imparfait, passé composé, conditionnel ni verbe en -ir tant que le parent ne les a pas débloqués (« débloque T2 »). Actuellement, la conjugaison porte sur le présent uniquement.
2. **Ne rien inventer.** Chaque affirmation s'appuie sur un chiffre de l'arbre ou sur une erreur réelle de `resultats.json`. Moins de 2 exercices corrigés sur un nœud : ne pas conclure. Ne pas deviner ce que l'enfant a écrit quand `ecrit` est absent.
3. **Ton.** Français, adressé au parent, concret, sans jargon (pas de codes dans `resume` et `commentaire`, sauf le code d'erreur dans `erreurs`). Aucun prénom. Ne jamais poser de diagnostic médical ou d'apprentissage.
4. **Une seule source de chiffres** : le site et `noeuds.py` donnent les mêmes scores ; en cas d'écart, le signaler au parent plutôt que de corriger à la main.
5. Ne modifier ni `items.json`, ni `resultats.json`, ni le contenu des semaines en cours.
