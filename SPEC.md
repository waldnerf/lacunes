# SPEC — Remise à niveau Français P4 (orthographe & conjugaison)

Version : 1.9 — 2026-12-23 · Statut : **validé, build v2 livré (diagnostic sur 7 jours) ; v1.7 en construction (site Faucon)**
Changements v1.7 : **site Faucon** (rangs de rapaces, page de progrès persistante) ; **tableau de bord systématique avec descente progressive** du domaine jusqu'à l'erreur précise (§9.4) ; **dictée audio quotidienne** lue par la voix du navigateur (§9.5, règle en §1.1).
Changements v1.1 : périmètre actif par période (§2.3).
Changements v1.2 : décisions du parent (démarrage 30/11/2026, saisie quotidienne) ; 36 compétences ; formats de V-ID / V-TPS ; structure réelle de `items.json` ; budgets et durées alignés sur l'implémentation.
Changements v1.6 : **aucun mot inventé** (test des sons refait avec des mots réels, contrôle A-12) ; **corrigé parent compact** (réponses seules, colonnes, sans saut de page par jour). Changements v1.5 : **`suivi.html`** (vue cumulée de l'évolution par domaine et par compétence, §9.2 bis), régénérée à chaque `fr.py analyser`. Changements v1.4 : **diagnostic Q00 étalé sur 7 jours** (303 items au lieu de 182, chaque compétence mesurée deux fois, 7 séances d'environ 15 à 18 min estimées). Changements v1.3 : **un seul PDF par quinzaine** (`Qnn-document.pdf`) qui regroupe couverture, guide parent, livret, bilan, cartes et corrigé (décision du parent).
Dossier racine : `lacunes/` · Ce document est la source de vérité : les scripts et les skills l'appliquent, ils ne le réinterprètent pas.

---

## 0. Objet, périmètre, hypothèses

| Élément | Décision |
|---|---|
| Élève | 9 ans, 4e primaire, Fédération Wallonie-Bruxelles (FWB) |
| Domaines | Orthographe lexicale, homophones, orthographe grammaticale (accords), conjugaison |
| Hors périmètre | Lecture, production de texte long, vocabulaire, grammaire de phrase (fonctions) |
| Rythme | 7 jours sur 7, 25 min par jour. Diagnostic : une semaine complète, du lundi 30/11 au dimanche 6/12/2026 (Q01 démarre le lundi 7/12) |
| Saisie | **Chaque jour** dans `saisie.html` (1 à 2 min) |
| Cycle | **Quinzaine** = 14 jours : J1–J13 séances d'entraînement, J14 bilan |
| Supports | **Un seul PDF par quinzaine** (`Qnn-document.pdf`) : couverture avec pages par partie, guide parent, livret enfant, bilan J14, cartes Leitner, corrigé parent. Les parties enfant sont imprimées et remplies à la main |
| Saisie des résultats | Page HTML locale, hors ligne (`saisie.html`), export JSON |
| Génération | Claude via 2 skills + scripts Python déterministes |
| Périmètre actif | **Uniquement la matière de la 1re moitié de la P4 (septembre → Noël)** + le socle P3. Les autres compétences sont verrouillées (§2.3) |
| Thèmes des phrases | sport, chevaliers, Romains, animaux, pays (rotation). **Aucun prénom de l'enfant** |
| Orthographe | L'orthographe rectifiée est celle enseignée en FWB : les corrigés acceptent les deux graphies et affichent la rectifiée en premier (ex. *maitresse / maîtresse*) |

### 0.1 Référence programme (référentiel FRALA, tronc commun FWB)

Attendus **P4** retenus :
- **Conjugaison** : indicatif présent, imparfait, futur simple, futur proche, passé composé, conditionnel présent ; impératif présent ; infinitif ; radical et terminaison. Verbes à maitriser à toutes les personnes : verbes en -ER à radical stable, verbes en -IR en -issant, *être*, *avoir*, *aller*.
- **Orthographe grammaticale** : accord du déterminant et de l'adjectif (genre, nombre), pluriel en -s, féminin en -e, accord sujet-verbe, règles particulières du pluriel et du féminin (les exceptions ne sont attendues qu'en fin de P5).
- **Orthographe lexicale** : c/ç, g/ge, g/gu, s entre deux voyelles, m devant m/b/p, -eil/-eille, a/à, ou/où, familles de mots, préfixes et suffixes, homophones choisis grâce au contexte.

Classé **P5 (anticipation)**, donc travaillé mais jamais prioritaire : accord du participe passé, passé simple, exceptions du pluriel (*bijoux, festivals*), verbes irréguliers fréquents hors *être/avoir/aller*.

Classé **P3 (socle)** : prioritaire s'il est en échec, car il conditionne la suite.

---

## 1. Principes pédagogiques (vérifiables)

| # | Principe | Comment c'est vérifié |
|---|---|---|
| P1 | Diagnostiquer avant d'entraîner | Q00 = diagnostic complet ; aucune quinzaine sans `etat.json` initialisé |
| P2 | Pratique quotidienne courte | Chaque séance est estimée entre 20 et 30 min (contrôle A-7) |
| P3 | Récupération active | Chaque séance commence par un rappel de mémoire (règle ou cartes Leitner) avant toute fiche |
| P4 | Espacement | Les compétences acquises reviennent selon un calendrier croissant (§5.3) |
| P5 | Entrelacement | À partir de J4, chaque séance mélange au moins 2 compétences |
| P6 | Triangulation | Chaque compétence est mesurée en 3 formats : Reconnaître (R), Compléter (C), Produire (P) |
| P7 | Remédiation selon le profil | Le mélange de formats dépend du profil d'erreur (§5.2) |
| P8 | Motivation | Ceintures de couleur, carte de progression, séance ludique J7, thèmes choisis |

### 1.1 Structure d'une séance (25 min)

| Bloc | Durée | Contenu |
|---|---|---|
| 1. Échauffement Leitner | 3 min | 5 cartes de la boîte (mots ratés, formes verbales) |
| 2. Rappel | 3 min | Énoncer la règle du jour de mémoire, puis vérifier sur la fiche-mémo |
| 3. Exercices | 12 min | 2 ou 3 blocs ciblés (budget d'items, §6.3) |
| 4. Dictée flash | 4 min | 2 ou 3 phrases, 25 à 40 mots, qui réutilisent la quinzaine |
| 5. Correction | 3 min | Correction avec le parent, mots ratés ajoutés à la boîte Leitner |

**Règle v1.7 : alternance des groupes verbaux** : à partir du 2e jour d’une semaine de drill, chaque jour mélange au moins 3 groupes de verbes (par exemple -ir, -dre, radical qui change, être/avoir/aller), et chaque groupe revient sur au moins 2 jours. Un jour = un seul groupe n’est admis que le premier jour d’introduction.

**Règle v1.7 : une dictée par jour, tous les jours** (au moins une, bloc `P-DICT` avec `audio: true`, §9.5), même les jours sans « Dictée flash » prévue. Exception : un jour déjà fait quand la règle s'applique (Q01, jour 1) n'est pas rouvert. La dictée du jour réutilise les formes travaillées ce jour-là.

**Règle v1.10 (à partir du 26 décembre 2026) :** les deux dictées du jour n’utilisent **que des mots présents dans les exercices de ce jour** (énoncés, réponses, séries). Chaque jour comporte aussi un drill « piège ent » : des mots où « ent » fait partie du mot (*parent, dent, vent, serpent, moment*), à mettre au pluriel avec s, et un choix pour les distinguer du « -ent » des verbes au pluriel.

**Règle v1.9 : deux dictées par jour à partir du 24 décembre 2026** (Q01, jours 3 à 5, puis toutes les semaines suivantes) : une **dictée de mots** (bloc `PHONO` avec `audio: true`, 8 mots) puis la **dictée de phrases** (`P-DICT`, règle ci-dessus). Les jours déjà commencés (Q01, jours 1 et 2) gardent leur contenu. Les mots sont de niveau 4e primaire (P4) : mots courants et mots-outils invariables (*toujours, souvent, beaucoup, pourquoi, aujourd’hui*), plus un mot par règle d’orthographe du trimestre (c/ç, g/ge, g/gu, s/ss, m devant b, m, p, lettre muette finale). Chaque mot porte le nœud de notation de sa règle (`L.CC`, `L.GGE`, `L.GGU`, `L.SSS`, `L.MBP`, `L.MUET`, `L.USU`).

J7 = **séance ludique** (même durée) : défi dictée chronométrée, quiz oral, jeu de cartes de conjugaison.
J14 = **bilan** (20 min, sans aide) + 5 min de ceinture et carte de progression.

### 1.2 Boîte Leitner (physique)

5 compartiments. Carte réussie → compartiment suivant. Carte ratée → compartiment 1.
Compartiment 1 tous les jours, 2 tous les 2 jours, 3 tous les 4 jours, 4 chaque semaine, 5 chaque quinzaine. Une carte réussie au compartiment 5 sort de la boîte.
Sources des cartes : mots ratés en dictée (saisis dans `saisie.html`) + formes verbales ratées. Le livret fournit chaque quinzaine une planche de cartes à découper pour les nouvelles formes ciblées.

---

## 2. Référentiel de compétences (`referentiel/competences.json`)

36 compétences en 4 familles (24 actives en T1). Niveau : S = socle P3, A = attendu P4, X = anticipation P5.

### Famille L — Orthographe lexicale
| Code | Compétence | Niv. |
|---|---|---|
| L-CC | c / ç (garçon, reçu, nous commençons) | A |
| L-GGE | g / ge (pigeon, nous mangeons) | A |
| L-GGU | g / gu (guerrier, bague) | A |
| L-SSS | s / ss entre deux voyelles (poison / poisson) | A |
| L-MBP | m devant m, b, p (jambe, lampe, emmener) | A |
| L-EIL | -eil/-eille, -ail/-aille, -euil/-euille | A |
| L-MUET | lettre muette finale par la famille (galop → galoper) | A |
| L-DERIV | préfixes et suffixes, familles de mots (terre, terrain, atterrir) | A |
| L-USU | mots-outils invariables et fréquents (liste fermée de 60 mots) | S |

### Famille H — Homophones
| Code | Compétence | Niv. |
|---|---|---|
| H-A | a / à | A |
| H-ET | et / est | S |
| H-SON | son / sont | A |
| H-ON | on / ont | A |
| H-OU | ou / où | A |
| H-CES | ces / ses | A |
| H-CE | ce / se | A |
| H-ER | -é / -er / -ez en finale verbale | A |

### Famille G — Accords
| Code | Compétence | Niv. |
|---|---|---|
| G-NB | pluriel en -s dans le groupe nominal (déterminant, nom, adjectif) | S |
| G-GR | féminin en -e de l'adjectif | S |
| G-PLX | pluriels particuliers : -eau/-eu → x, -al → -aux, mots en s/x/z | A |
| G-FEMX | féminins particuliers : -er/-ère, -eux/-euse, -f/-ve, -on/-onne, -en/-enne | A |
| G-SV | accord sujet-verbe, sujet placé juste avant le verbe | S |
| G-SV2 | sujet éloigné, inversé, pronom, sujets multiples | A |
| G-PP | accord du participe passé avec être | X |

### Famille V — Conjugaison
| Code | Compétence | Niv. |
|---|---|---|
| V-ID | identifier le verbe, l'infinitif, le radical et la terminaison | A |
| V-TPS | reconnaître le temps d'une forme | A |
| V-PR1 | présent des verbes en -ER (y compris -cer et -ger) | S |
| V-PR2 | présent des verbes en -IR en -issant | A |
| V-PRA | présent de être, avoir, aller | S |
| V-IMP | imparfait | A |
| V-FUT | futur simple | A |
| V-FPR | futur proche | A |
| V-PC | passé composé (auxiliaire + participe en -é, -i, été, eu, allé) | A |
| V-CND | conditionnel présent | A |
| V-IMPV | impératif présent | A |
| V-IRR | irréguliers fréquents : faire, dire, prendre, venir, pouvoir, vouloir, voir | X |

### 2.1 Schéma d'une compétence
```json
{
  "code": "H-SON",
  "famille": "H",
  "niveau": "A",
  "libelle": "son / sont",
  "regle_enfant": "« sont » est le verbe être : je peux dire « étaient ». « son » veut dire « le sien » : je peux dire « mon ».",
  "test_substitution": "sont → étaient ; son → mon",
  "exemples": ["Les chevaliers sont prêts.", "Le chevalier range son épée."],
  "pieges": ["sujet éloigné : Les chevaux du roi sont…"],
  "formats": ["R", "C", "P"],
  "prerequis": ["V-PRA"],
  "frequence": 3,
  "erreurs_typiques": ["E-HOM"],
  "cibles_lexicales": []
}
```
`formats` : V-ID = R et C ; V-TPS = R seulement (ce sont des compétences d'identification). La maîtrise globale est renormalisée sur les formats autorisés.
`frequence` vaut de 1 à 3 (fréquence d'usage à l'écrit) et sert au calcul de la priorité. `prerequis` forme un graphe sans cycle (contrôle A-1).

### 2.2 Graphe de prérequis (extrait)
- V-PRA → V-PC, V-FPR, H-SON, H-ON, H-A, H-ET
- G-SV → G-SV2 → G-PP
- V-ID → V-TPS, H-ER
- V-PR1 → V-IMP, V-FUT, V-IMPV ; V-FUT → V-CND
- L-GGE / L-CC → V-PR1 (formes en -geons et -çons)

### 2.3 Périmètre actif par période

Chaque compétence porte un champ `periode` : `T1` (septembre → Noël), `T2` (janvier → fin d'année) ou `P5` (anticipation). Le fichier `referentiel/perimetre.json` liste les compétences **déverrouillées** :

```json
{ "actif": ["T1"], "forcees_actives": [], "verrouillees": [], "maj_le": "2026-11-29" }
```

Règle bloquante : **aucun item, aucun focus, aucune question du diagnostic ne porte sur une compétence verrouillée** (contrôle A-11). En janvier, le parent demande « débloque T2 » : les compétences T2 entrent comme « à mesurer » et le bilan suivant les évalue.

Le programme FWB ne découpe pas l'année ; la répartition dépend de l'école. Répartition proposée par défaut, **à confirmer avec le cahier de leçons** (les lignes « à confirmer » sont les plus variables d'une école à l'autre) :

| Famille | T1 — avant Noël (actif) | T2 — après Noël (verrouillé) |
|---|---|---|
| L | L-USU, L-CC, L-GGE, L-GGU, L-SSS, L-MBP, L-MUET | L-EIL, L-DERIV |
| H | H-A, H-ET, H-SON, H-ON, H-OU, H-ER | H-CES, H-CE *(à confirmer)* |
| G | G-NB, G-GR, G-SV, G-SV2 | G-PLX *(à confirmer)*, G-FEMX |
| V | V-ID, V-TPS, V-PR1, V-PRA, V-FPR, V-PC, V-IMP | V-FUT *(à confirmer)*, V-PR2 *(à confirmer)*, V-CND, V-IMPV |
| P5 | — | G-PP, V-IRR (toujours hors périmètre prioritaire) |

T1 compte ainsi 24 compétences.

---

## 3. Formats et types d'items

Un **item** est la plus petite unité notée : une seule cible, un seul code de compétence, un seul format, une note de 0 ou 1.

| Format | Types | Description | Temps estimé |
|---|---|---|---|
| R — Reconnaître | `R-QCM` | entourer la bonne forme parmi 2 ou 3 | 15 s |
| | `R-ID` | souligner, identifier (verbe, infinitif, temps) | 20 s |
| | `R-TRI` | classer dans un tableau (1 item par mot) | 10 s |
| C — Compléter | `C-TROU` | phrase à trou, la cible est signalée | 25 s |
| | `C-TAB` | case de tableau de conjugaison | 15 s |
| P — Produire | `P-DICT` | cible repérée dans une dictée (non signalée) | 8 s par mot dicté + 60 s de relecture |
| | `P-REEC` | réécrire une phrase (temps, nombre, genre) ; 1 item par cible transformée | 60 s par phrase |
| | `P-LIBRE` | écrire une phrase imposée (ex. avec « sont ») | 60 s |

Règle de triangulation : une cible P n'est jamais signalée à l'enfant. En C elle est signalée ; en R la réponse est visible.

### 3.1 Structure de `items.json`
```
{ quinzaine, type: "diagnostic"|"quinzaine"|"global", forme, version_items, date_debut, titre,
  cartes: [ {recto, verso} ]                       # planche Leitner (quinzaines)
  jours: [ { jour, titre, themes, fiches: [codes], consignes_parent: [...],
             blocs: [ { id, type, titre, consigne, consigne_parent?,
                        texte?  (P-DICT), lignes? , phrases? [{id, consigne, enonce, reponse}] (P-REEC),
                        items: [ item ] } ] } ] }
```
Champs d'un item : `id` (`Q03-J5-B2-04`), `competence`, `format` (R/C/P), `type`, `reponses` (liste, graphies admises), `theme`, `difficulte`, `justification` (le truc), et selon le type :
- `R-QCM` : `enonce` avec `{}` à la place du choix, `options` (le rendu mélange l'ordre de façon déterministe) ;
- `R-ID` : `enonce` (la réponse est le mot à souligner) ;
- `C-TROU` : `enonce` avec `___`, `aide` (ex. « c ou ç », « camper, présent ») ;
- `C-TAB` : `verbe`, `temps`, `personne` (vérifiés par le conjugueur) ;
- `P-DICT` : `cible`, `occurrence` (n-ième apparition dans `texte`) ;
- `P-REEC` : `phrase` (id de la phrase), `cible` ;
- `PHONO` : `cible` (mot réel ; compétence spéciale `PHONO`, hors maîtrise, sert à l'alerte).

---

## 4. Arborescence et fichiers

```
lacunes/
├── SPEC.md                      ← ce document
├── suivi.html                   ← tableau de suivi cumulé (ouvrir par double-clic), régénéré à chaque analyse
├── referentiel/
│   ├── competences.json         ← les 36 compétences (versionné)
│   ├── mots-usuels.json         ← liste fermée L-USU
│   └── verbes.json              ← verbes autorisés par compétence (-ER stables, -IR en -issant, irréguliers)
├── scripts/                     ← Python 3, bibliothèque standard uniquement
│   ├── fr.py                    ← point d'entrée : valider | rendre | analyser | planifier
│   ├── conjugueur.py            ← conjugaison de référence (contrôle A-5)
│   ├── modeles/                 ← saisie.html (page de saisie) · guide.html (guide parent inclus dans chaque document)
│   └── tests/                   ← test_conjugueur.py (unitaires) · simuler.py (bout en bout dans /tmp)
├── _auteur/                     ← scripts auteur : référentiel, Q00 forme A, puis qNN.py par quinzaine (relancer = nouvelle version)
├── etat/
│   ├── etat.json                ← maîtrise courante par compétence et par format
│   ├── historique.json          ← un instantané par quinzaine
│   └── leitner.json             ← mots et formes envoyés en boîte, par quinzaine
└── quinzaines/
    ├── Q00-diagnostic/
    │   ├── items.json · Q00-document.pdf · saisie.html
    │   ├── resultats.json       ← exporté par le parent
    │   ├── rapport.pdf          ← rapport de 1 page pour le parent
    │   ├── qc.md                ← journal de contrôle qualité
    │   └── manifest.json        ← versions, empreintes, graine
    ├── Q01/
    │   ├── plan.json · items.json · Q01-document.pdf · saisie.html
    │   └── resultats.json · rapport.pdf · qc.md · manifest.json
    └── …
```

`Qnn-document.pdf` est l'unique document imprimable. Sa couverture indique les pages de chaque partie : le parent imprime le livret, garde la partie « Bilan du jour 14 » de côté jusqu'à J14 et ne montre pas le corrigé.

---

## 5. Algorithmes (déterministes, implémentés dans `fr.py`)

### 5.1 Score et maîtrise

Pour une quinzaine n, une compétence k et un format f :
- `s = réussites pondérées / items pondérés`, avec un poids de **1,0** pour les items du bilan J14 et du diagnostic, et de **0,5** pour les items des séances J1 à J13 (pratique guidée, juste après la règle).
- `N` = nombre d'items pondérés observés.
- Mise à jour : `M[k,f] ← α·s + (1−α)·M[k,f]` avec `α = 0,6 × min(1, N/4)`. Au diagnostic, `α = 1`.
- Si un format n'a pas été observé, M[k,f] ne change pas et `age[k,f]` augmente de 1.
- Maîtrise globale : `M[k] = 0,2·M[k,R] + 0,3·M[k,C] + 0,5·M[k,P]` (Produire est l'objectif final), renormalisée sur les formats autorisés et déjà observés.

| Statut | Condition |
|---|---|
| 🔴 rouge | M[k] < 0,60 |
| 🟠 orange | 0,60 ≤ M[k] < 0,85 |
| 🟢 vert | M[k] ≥ 0,85 |
| ⭐ acquis | vert sur 2 bilans consécutifs **et** M[k,P] ≥ 0,85 |
| ⚪ à mesurer | moins de 2 items observés dans un format, ou âge ≥ 3 quinzaines |

### 5.2 Profil d'erreur (triangulation)

Évalué dans l'ordre ; la première règle qui correspond s'applique.

| Profil | Condition | Remédiation (mélange de formats) |
|---|---|---|
| `REGLE` règle non connue | R < 0,60 et C < 0,60 | fiche-mémo + enseignement explicite ; R 40 %, C 40 %, P 20 % ; P seulement à partir de la 2e séance |
| `FORMES` formes non mémorisées (V-*, G-PLX, G-FEMX) | R ≥ 0,60 et C < 0,60 | C-TAB + cartes Leitner ; R 10 %, C 60 %, P 30 % |
| `AUTO` connue mais pas automatique | R ≥ 0,80 et P < 0,60 | dictées flash et réécritures ; R 0 %, C 30 %, P 70 % |
| `FRAGILE` | les autres cas en rouge ou orange | R 20 %, C 40 %, P 40 % |
| `MAINTIEN` | vert ou acquis | 1 ou 2 items P dans les dictées |

### 5.3 Typologie des erreurs

Saisie facultative de « ce qu'il a écrit » pour les items P. Le classement est automatique par règles, puis relu par Claude.

| Code | Erreur | Règle de détection (exemple) |
|---|---|---|
| E-HOM | homophone confondu | la forme écrite est l'autre membre de la paire |
| E-NB | marque de nombre absente ou en trop | même mot, -s ou -x en plus ou en moins |
| E-GR | marque de genre | même mot, -e en plus ou en moins |
| E-SV | accord sujet-verbe | -nt / -t / -s absent ou fautif sur un verbe |
| E-TERM | terminaison verbale | radical correct, terminaison fautive |
| E-RAD | radical verbal | radical fautif (*il prendait*) |
| E-AUX | auxiliaire | mauvais auxiliaire au passé composé |
| E-POS | règle de position | c/ç, g/ge/gu, s/ss, m/n |
| E-MUET | lettre muette absente | finale muette absente |
| E-USU | mot d'usage | erreur sur un mot de la liste fermée |
| E-PHON | transcription du son fausse | la forme écrite ne se prononce pas comme la cible (*cheval → chval, bateau → badeau*) |

**Alerte orthophoniste** : si E-PHON représente au moins 15 % des erreurs en dictée sur 2 quinzaines, ou si le diagnostic phonologique de Q00 donne moins de 6 sur 8, le rapport conseille un bilan orthophonique. Le système ne pose aucun diagnostic.

### 5.4 Planification d'une quinzaine (`fr.py planifier`)

1. **Éligibilité** : seules les compétences du périmètre actif (§2.3) sont considérées. Une compétence est éligible au focus si tous ses prérequis sont au moins orange. Sinon c'est le prérequis rouge qui devient candidat.
2. **Priorité** : `p = (1 − M[k]) × frequence × facteur_niveau × (1 + 0,2 × nb_quinzaines_en_rouge)` avec un facteur S = 1,2, A = 1,0, X = 0,4.
3. **Focus** : les 3 compétences rouges de plus forte priorité au maximum, dont 2 au plus de la même famille. Une compétence en profil REGLE compte double dans cette limite, ce qui ramène le focus à 2 compétences.
4. **Secondaires** : jusqu'à 4 compétences orange, par priorité.
5. **Maintien** : les compétences vertes ou acquises dont l'échéance tombe (validées à Q, puis revues à Q+1, Q+2, Q+4, Q+8) et les compétences « à mesurer ».
6. **Budget** : 12 min d'exercices par séance, soit environ 12 séances × 12 min = 144 min (J7 ludique et J14 bilan à part). Répartition : **60 % focus, 25 % secondaires, 15 % maintien.** Sans compétence rouge, le focus passe aux oranges de plus forte priorité.
7. **Calendrier type des 14 jours** :

| Jour | Contenu |
|---|---|
| J1 | Focus A : fiche-mémo + exercices |
| J2 | Focus A + secondaire 1 |
| J3 | Focus B : fiche-mémo + exercices |
| J4 | A + B (début de l'entrelacement) |
| J5 | Focus C : fiche-mémo (ou A + B renforcés s'il n'y a que 2 focus) |
| J6 | A + B + C + secondaires |
| J7 | Séance ludique : défi dictée, quiz oral, cartes |
| J8 | Mini-contrôle interne A, B, C (6 items, au format P de préférence) |
| J9–J12 | Mélange de tous les focus et secondaires, 1 à 2 items de maintien par jour |
| J13 | Révision générale + relecture des fiches-mémo |
| J14 | Bilan |

8. **Thèmes** : rotation sur les 5 thèmes, un thème principal par jour, aucun thème 2 jours de suite. Graine = numéro de quinzaine, donc la rotation est reproductible.
9. **Forçage par le parent** : le fichier de demande peut contenir `forcer: [codes]` (par exemple la leçon du moment en classe) et `exclure: [codes]`. Une compétence forcée prend la place de focus de plus faible priorité.
10. Sortie : `plan.json`, qui donne pour chaque jour les blocs avec `{competence, format, type, nb_items, theme}`.

### 5.5 Composition du bilan J14
- Chaque focus : au moins 3 items R, 3 items C et 3 items P (dont au moins 2 en dictée).
- Chaque secondaire : au moins 2 items C et 2 items P.
- Chaque compétence de maintien ou « à mesurer » : 1 ou 2 items P.
- Une dictée de bilan de 50 à 70 mots, qui porte la majorité des items P.
- Total : 35 à 50 items, 20 min maximum. **Aucun item du bilan ne reprend une phrase des séances** (empreinte) : les items sont isomorphes mais nouveaux.

### 5.6 Bilans globaux
À la fin de Q03, Q06 puis toutes les 3 quinzaines, le J14 est remplacé par un **bilan global** : une forme parallèle du diagnostic (versions B, C…), qui recalibre toutes les compétences, y compris celles qui sont acquises.

---

## 6. Règles de rédaction des items (pour Claude)

### 6.1 Langue et niveau
- Phrases de 15 mots maximum (25 en dictée), vocabulaire courant de 9 ans, un seul mot inconnu possible par phrase s'il est lié au thème (*écuyer, gladiateur*).
- **Aucun mot inventé, nulle part** (ni pseudo-mots, ni mots fantaisistes dans les exercices de lecture ou d'écriture) : tout mot proposé à l'enfant existe en français (contrôle A-12 bloquant sur les items PHONO, A-10 sur le reste). Les distracteurs de QCM sont des orthographes fautives de mots réels, jamais des mots inventés.
- Personnages inventés autorisés (un chevalier, une louve, une gladiatrice) ; jamais le prénom de l'enfant.
- Les verbes en V-* sont pris dans `verbes.json` pour la compétence visée. Les irréguliers hors *être/avoir/aller* sont réservés à V-IRR.

### 6.2 Absence d'ambiguïté (règle bloquante)
- **Une seule réponse correcte.** Pour un homophone, le contexte doit imposer la réponse et le `test_substitution` doit trancher. *Contre-exemple interdit : « Il range (ses/ces) affaires », où les deux sont possibles.*
- Les distracteurs d'un QCM sont plausibles (même son) et faux sans discussion.
- Dans une phrase à trou ou une réécriture de conjugaison, le temps et la personne sont donnés explicitement.

### 6.3 Densité
- Une séance comporte 25 à 45 items notés au total (exercices et dictée).
- Les dictées réutilisent en priorité les mots et formes travaillés dans la quinzaine et les entrées de `leitner.json`.
- Chaque fiche-mémo tient sur une demi-page : la règle en une phrase, le truc (substitution), 3 exemples sur le thème du jour, 1 piège.

### 6.4 Orthographe rectifiée
`reponses` liste les deux graphies quand elles diffèrent ; le corrigé montre la rectifiée. Les mots concernés sont listés dans `mots-usuels.json` (`rectifiee`).

---

## 7. Contrôle qualité : 4 portes

Une quinzaine n'est livrée que si les portes A, B et C sont franchies. Tout est consigné dans `qc.md`.

### Porte A — automatique et bloquante (`fr.py valider`)
| # | Contrôle |
|---|---|
| A-1 | `items.json` et `plan.json` respectent leur schéma ; ids uniques ; codes et formats existants ; graphe des prérequis sans cycle |
| A-2 | Le plan est respecté : nombre d'items par compétence et par format à ±10 % près |
| A-3 | Le bilan respecte la composition du §5.5 |
| A-4 | Cohérence des items : `C-TROU` contient exactement un `___` ; QCM : réponse présente dans les options, options distinctes ; P-DICT : la cible existe à la position indiquée du texte |
| A-5 | **Conjugaison** : chaque réponse V-* est vérifiée par `conjugueur.py` (tous les temps P4 pour -ER, -IR en -issant, être, avoir, aller, plus une table fermée pour V-IRR) |
| A-6 | Pluriels et féminins G-PLX et G-FEMX vérifiés par règles |
| A-7 | Durée estimée (temps du §3) : diagnostic 15–30 min par séance ; quinzaine 11–21 min de contenu par jour, auxquels s'ajoutent 9 min fixes (Leitner, rappel, correction) |
| A-8 | Aucune répétition : aucune empreinte d'énoncé commune avec les 2 quinzaines précédentes, ni entre les séances et le bilan |
| A-9 | Longueur des phrases ; rotation des thèmes ; liste noire de prénoms |
| A-10 | Mots inconnus d'un dictionnaire français (avertissement, non bloquant, à vérifier en porte B) |
| A-12 | **Aucun mot inventé** : chaque cible PHONO existe dans le dictionnaire (bloquant) |
| A-11 | **Périmètre** : chaque item porte sur une compétence active ; dans les phrases, aucune forme verbale à un temps verrouillé (ex. pas de futur simple ni de conditionnel tant que V-FUT et V-CND sont verrouillées), vérifié par le conjugueur sur les verbes des énoncés |

En cas d'échec, Claude corrige les items en cause et relance. Au bout de 3 itérations, il s'arrête et signale le problème.

### Porte B — relecture indépendante (sous-agent sans contexte de rédaction)
Liste de contrôle appliquée à **chaque** item, avec un verdict OK ou KO et une raison :
1. La réponse attendue est la seule correcte.
2. L'item mesure bien la compétence de son code, et non une autre.
3. Le français est correct et naturel ; le niveau convient à une P4.
4. La consigne est compréhensible par un enfant de 9 ans sans aide.
5. Il n'y a pas d'indice involontaire (par exemple « Les … » qui trahit le pluriel dans un item H-SON).
6. Les graphies rectifiées sont cohérentes.

Si un item est KO, il est corrigé, puis on repasse la porte A et la relecture des items modifiés.

### Porte C — rendu
- Les PDF sont générés et le nombre de pages correspond à l'attendu.
- Chaque page est rendue en image et vérifiée : aucun débordement, lignes d'écriture d'au moins 10 mm, cases de tableau d'au moins 12 mm, police d'au moins 13 pt pour l'élève.
- `saisie.html` est ouvert en navigateur sans affichage (headless) : aucune erreur JavaScript, nombre d'items affichés égal à celui de `items.json`, un export d'essai valide le schéma.

### Porte D — parent (légère)
Avant J1, le parent survole le corrigé du J1. Toute erreur signalée entraîne une correction et une régénération en version v2, et le `manifest.json` est mis à jour.

---

## 8. Rendu (`fr.py rendre`)

- Moteur : gabarits HTML et CSS, puis Chrome sans affichage → PDF A4. Le rendu est déterministe : mêmes `items.json`, même PDF.
- **Document unique** `Qnn-document.pdf`, dans cet ordre : couverture (tableau des parties avec numéros de pages, mesurés en rendant chaque partie seule) → guide parent → livret enfant → bilan J14 (quinzaines) → cartes Leitner (quinzaines ; le recto tombe toujours sur une page impaire, une page blanche est ajoutée si besoin) → corrigé parent. Numéro « page x / n » en bas de chaque page. Si le nombre de pages réel diffère de celui de la couverture, le rendu le signale.
- **Livret élève** : 1 ou 2 pages par jour. En-tête « Jour N · thème », case « temps : __ min », pictogramme de thème. Fiche-mémo encadrée les jours d'introduction. Pas de code de compétence visible par l'enfant.
- **Corrigé parent** : réponses, code de compétence et de format discrets, « à observer » (piège attendu), texte complet des dictées avec cibles surlignées, consignes de dictée.
- **Bilan élève** : partie séparée du document, même mise en page, sans aide.
- **Cartes Leitner** : planche de 12 cartes, recto (question) puis verso en miroir (réponse), à imprimer recto-verso et découper.
- **Rapport parent** (après saisie) : 1 page avec la carte des compétences par famille (couleurs), l'évolution depuis Q00, le profil de chaque focus, les erreurs dominantes, le plan des 2 semaines suivantes et les alertes éventuelles.

---

## 9. Page de saisie (`saisie.html`)

- Fichier unique autonome, hors ligne, sans bibliothèque externe. Les items de la quinzaine et l'historique (`historique.json`) y sont intégrés au moment du rendu.
- **Onglet Saisie** : un jour par section. Pour chaque item : ✓ / ✗ / non fait, plus un bouton « tout juste » par bloc. Pour les items P : un champ facultatif « il a écrit ». Par jour : séance faite (oui/non), durée réelle, humeur (😀 😐 😟), mots ratés à mettre en boîte.
- **Sauvegarde automatique** dans le navigateur (localStorage, avec try/catch) pour pouvoir saisir jour après jour.
- **Export** : bouton « Exporter les résultats » → `resultats.json`. Sous Edge ou Chrome, une fenêtre permet de choisir directement le dossier de la quinzaine ; sinon le fichier va dans Téléchargements et le parent le déplace (ou le glisse dans la conversation).
- **Contrôles avant export** : un bilan incomplet bloque l'export ; des séances incomplètes donnent seulement un avertissement.
- **Onglet Tableau de bord** : scores en direct par compétence et par format (couleurs), mots à écrire (sons), historique des quinzaines précédentes. Ceintures et régularité : dans `rapport.pdf`.

### 9.1 Schéma `resultats.json`
```json
{
  "quinzaine": "Q03",
  "version_items": "v1",
  "saisi_le": "2026-12-28",
  "jours": [
    {"jour": 1, "faite": true, "duree_min": 27, "humeur": "😀", "mots_rates": ["guerrier"]}
  ],
  "items": [
    {"id": "Q03-J05-B2-04", "etat": "faux", "ecrit": "son"},
    {"id": "Q03-J14-B1-01", "etat": "juste"}
  ]
}
```
`etat` prend l'une des valeurs `juste`, `faux` ou `non_fait`. Un item `non_fait` est exclu du calcul.

### 9.2 Schéma `etat.json`
```json
{
  "version_referentiel": "1.0",
  "derniere_quinzaine": "Q03",
  "competences": {
    "H-SON": {
      "M": {"R": 0.92, "C": 0.75, "P": 0.40},
      "N": {"R": 6, "C": 8, "P": 5},
      "age": {"R": 0, "C": 0, "P": 0},
      "global": 0.59,
      "statut": "rouge",
      "profil": "AUTO",
      "quinzaines_rouge": 2,
      "verts_consecutifs": 0,
      "acquis_le": null,
      "prochaine_revue": null
    }
  },
  "alertes": [],
  "regularite": {"seances_faites": 13, "sur": 14}
}
```

### 9.3 `suivi.html` — suivi de l'évolution (cumulé)

Page autonome, hors ligne, générée par `fr.py suivi` (appelée automatiquement à la fin de `fr.py analyser`) à partir de `etat.json`, `historique.json` et `leitner.json`. Elle est vide (message d'accueil) avant l'analyse du test de départ.
1. **Indicateurs** : quinzaines mesurées, compétences rouges / orange / vertes / acquises, régularité cumulée, mots en boîte Leitner, alertes (orthophoniste).
2. **Par domaine** (lexicale, homophones, accords, conjugaison) : courbe de la maîtrise globale par quinzaine, avec Reconnaître, Compléter et Produire superposés.
3. **Par compétence** : grille compétence × quinzaine colorée (rouge, orange, vert, acquis), flèche de tendance (écart de plus de 5 points entre les deux dernières mesures) ; clic sur une ligne = détail R / C / P, profil et erreurs dominantes.
4. **À surveiller** (rouge depuis 2 quinzaines ou plus, ou en recul) et **progrès**.
5. **Régularité et humeur** par quinzaine.

### 9.4 Site Faucon : progrès et tableau de bord à descente (v1.7)

Le site (`app/`, Next.js) conserve **toutes** les semaines : rien n'est effacé au changement de semaine. Page `/suivi` (« Mes progrès »), ouverte à l'enfant sans code ; le texte des analyses (`analyse:<semaine>`) reste réservé au parent.

**Rangs** : 5 rapaces selon le nombre cumulé de bonnes réponses (hors Q00) : Faucon 0, Aigle 150, Chouette 450, Balbuzard 900, Condor 1 500. Aucun compte à rebours chiffré : dix petits carrés et un encouragement.

**Descente systématique.** Toutes les mesures se rattachent à l'arbre `taxonomie.json`. On descend par clic, avec un fil d'Ariane (`Progrès › Conjugaison › Le présent › Verbes en -er`) et une adresse par niveau (`/suivi/<noeud>`) :

| Niveau | Ce qu'on voit |
|---|---|
| 1. Domaines | 5 branches (V, H, G, L, S) : % global, tendance, nombre de réponses, tri du plus faible au plus fort |
| 2. Thèmes puis sous-thèmes | même mise en page, un niveau plus bas |
| 3. Compétences | une ligne par compétence : statut (rouge, orange, vert, acquis) et score |
| 4. Erreurs précises | chaque item raté : consigne, **réponse attendue**, **ce que l'enfant a écrit** (si saisi), jour et semaine ; les cibles **ratées au moins 2 fois** sont regroupées en tête |

Chaque niveau affiche : le score par semaine (une série, un seul axe), un tableau équivalent, et ses enfants directs triés du plus faible au plus fort. Les chiffres sont cohérents d'un niveau à l'autre (la somme des enfants égale le parent). Le niveau 4 est visible de l'enfant (pour retravailler) ; seuls les commentaires d'analyse restent au parent.

**Interface tablette (v1.8)** : écrans pensés pour une tablette Samsung (800 px en portrait, 1280 px en paysage) sans défilement inutile ; accueil en 3 cartes côte à côte (Enfant, Progrès, Parent) ; onglets « Mes exercices » et « Mes progrès » toujours visibles ; carte de rang avec la piste de progression alignée sur les 5 rapaces ; bandeau « Jour N » fixe au défilement ; **chaque jour porte un `objectif`** (une phrase, champ `objectif` du jour) affiché avant les activités ; exercices systématiques (séries de conjugaison) présentés en tableau aligné ; texte des exercices plus petit que le bandeau.

**Charte visuelle (v1.7)** : noir et blanc ; **aucun emoji ni pictogramme-caractère** dans l’interface (texte seul ; les seules images sont les rapaces) ; boutons en texte (« Écouter », « Plus lentement »).

### 9.5 Dictée audio quotidienne (v1.7)

- **Une dictée par jour**, 4 à 6 phrases (25 à 50 mots), qui reprend les formes du jour. Bloc `P-DICT` avec `audio: true`, `texte` et des items P dont la `cible` est un mot du texte (non signalée, §3).
- **Lecture par la voix du navigateur** (Web Speech, voix française). Le texte n'est jamais dans le HTML : il est demandé à l'ouverture (`/api/enfant/dictee`).
- **Déroulé** : écouter le texte en entier sans écrire, puis phrase par phrase (ponctuation dite : « virgule », « point »), puis relecture du texte entier.
- **Écoutes illimitées** ; boutons « Écouter » et « Plus lentement » (débit réduit). Sans voix française sur l'appareil : message « demande à un adulte de lire ».
- **Réponse sur papier**, correction par le parent ou avec lui : toucher les mots ratés dans le texte, champ facultatif « il a écrit » (alimente les erreurs précises du §9.4).
- Écran unique : le texte en entier, puis une ligne par phrase, chacune avec « Écouter » et « Plus lentement » côte à côte. Pas d’indice affiché pour la dictée.
- **Dictée de mots (v1.9)** : même écran, une ligne par mot (« Mot 1 » à « Mot 8 »), chacune avec « Écouter » et « Plus lentement » ; pas de texte en entier ni de ponctuation dite. Le mot est lu seul (`/api/enfant/dictee` renvoie `mots`). Correction : toucher les mots ratés, champ « il a écrit » facultatif.
- **Tous les mots peuvent être marqués faux** dans une dictée ou une réécriture, pas seulement les mots ciblés ; ces erreurs « libres » sont rangées sous le nœud `L.DICT` (Mots d’une dictée ou d’une réécriture) et nourrissent le bilan mot par mot (§9.4).
- Les erreurs de dictée entrent dans les mêmes scores, rangs et tableaux que les autres items.

---

## 10. Diagnostic Q00 (spécification)

- **7 séances de 15 à 18 min de contenu estimé** (20 à 25 min au rythme réel de l'enfant), une par jour, du lundi au dimanche : J1 mots à écrire + dictée + homophones, J2 lettres et petits mots, J3 dictée du dauphin + mots à compléter, J4 verbe, accords et petits mots, J5 accords (dictée + transformations), J6 temps de conjugaison, J7 grande dictée + verbes. Jour manqué : refait le lendemain, dans l'ordre.
- **Couverture** : uniquement le périmètre actif (T1, 24 compétences). Chaque compétence est mesurée par au moins 3 items par format (4 pour la plupart) : 303 items au total (90 R, 93 C, 120 P), soit deux passages par compétence, ce qui fiabilise le diagnostic. Aucune compétence T2 ou P5, y compris dans le texte des dictées.
- **Dictées** : 5 dictées (J1, J3, J5, J6, J7 ; 60 à 90 mots), qui portent la majorité des items P.
- **Test phonologique** (S1, 2 min) : dictée de 8 mots réels, réguliers à l'oreille (*pirate, melon, volcan…*) ; toute écriture qui se lit pareil est juste. Elle mesure la transcription des sons.
- 303 cibles notées au total (forme A, items v2).
- Les 5 thèmes sont répartis sur les 7 séances.
- Les formes parallèles B et C sont produites **avant la fin de Q03** (premier bilan global, §5.6), avec le même script auteur.
- Après saisie : `fr.py analyser` initialise `etat.json` (α = 1), produit le rapport, puis `planifier` construit Q01.

---

## 11. Les skills

### 11.1 `francais-bilan` — saisie → analyse → rapport
Déclencheurs : « voici les résultats », « analyse la quinzaine », un `resultats.json` déposé.
1. Localiser `lacunes/` sur l'ordinateur, copier dans l'espace de travail `etat/`, `referentiel/`, `scripts/` et le dossier de la quinzaine.
2. `fr.py analyser Qn` : validation du schéma et de la complétude, scores, profils, erreurs, alertes. Si le fichier est incomplet, s'arrêter et lister ce qui manque.
3. Claude relit les erreurs « il a écrit » que les règles ont mal classées et ajuste leur code (consigné dans `qc.md`).
4. Mise à jour de `etat.json`, `historique.json` et `leitner.json` ; génération de `rapport.pdf`.
5. Recopie dans le dossier ; message au parent : 3 lignes (progrès, focus suivants, alerte éventuelle).

### 11.2 `francais-quinzaine` — génération de Qn+1
Déclencheurs : « nouvelle quinzaine », « prépare la suite », « génère Q04 ».
1. Si les résultats de Qn ne sont pas encore analysés, lancer d'abord `francais-bilan`.
2. Lire les demandes du parent (`forcer`, `exclure`, date de début).
3. `fr.py planifier` → `plan.json`.
4. Claude rédige `items.json` en suivant **exactement** le plan et les règles du §6.
5. Porte A (`fr.py valider`) : boucle de correction, 3 itérations au maximum.
6. Porte B : relecture par un sous-agent indépendant.
7. `fr.py rendre` → `Qnn-document.pdf` (document unique) et `saisie.html`.
8. Porte C : contrôle visuel des pages et test de la saisie.
9. `manifest.json` (versions, empreintes, graine, résultat de chaque porte), recopie dans le dossier, message au parent : focus de la quinzaine, ce qu'il faut imprimer, date du bilan.

### 11.3 Reproductibilité
- **Déterministe** : analyse, plan, contrôles, rendu. Mêmes entrées, même résultat ; tests unitaires dans `scripts/tests/`.
- **Non déterministe mais figé** : la rédaction des items par Claude. Une fois validé, `items.json` est la source de vérité ; `fr.py rendre` régénère les PDF à l'identique.
- **Versionnage** : `version_referentiel`, `version_scripts` et `version_items` (v1, v2…) sont inscrits dans chaque `manifest.json`. Une modification du référentiel n'invalide pas l'historique : les codes ne sont jamais renommés, seulement ajoutés ou dépréciés.
- **Environnement d'exécution** : l'espace de travail de Claude (Linux, Python 3, Chrome sans affichage). Aucune installation n'est nécessaire sur l'ordinateur du parent ; seuls les fichiers y sont recopiés.

---

## 12. Rôles et temps

| Qui | Quoi | Temps |
|---|---|---|
| Enfant | 1 séance par jour | 25 min |
| Parent | dictée et correction quotidiennes | inclus dans les 25 min |
| Parent | saisie dans `saisie.html` | 1 à 2 min par jour, ou 10 min en fin de quinzaine |
| Parent | relecture du corrigé J1, impression | 10 min par quinzaine |
| Claude | analyse + génération + contrôles | une conversation par quinzaine |

---

## 13. Critères d'acceptation du build v1

1. `competences.json` contient les 36 compétences, conformes au schéma, avec un graphe de prérequis sans cycle.
2. `conjugueur.py` passe les tests sur 100 % des formes P4 attendues.
3. `fr.py analyser / planifier / valider / rendre / tableau` fonctionnent sur un jeu de résultats simulé, sur 3 quinzaines enchaînées (Q00 → Q01 → Q02).
4. Q00 forme A et ses formes parallèles B et C sont produites et passent les portes A, B et C.
5. Le guide parent tient sur 4 pages au plus et figure dans chaque document unique.
6. `saisie.html` fonctionne hors ligne sous Edge et Chrome, avec export conforme au schéma.
7. Les 2 skills sont proposés et chacun fait référence à ce document.
8. (v1.7) Chaque jour de chaque semaine contient au moins une dictée audio ; le validateur refuse un jour sans `P-DICT` `audio: true`.
9. (v1.7) `/suivi/<noeud>` existe pour chaque nœud de la taxonomie ; la somme des scores des enfants égale celle du parent ; le niveau « erreurs précises » montre attendu et écrit.

### 13.1 État du build v1 (29/11/2026)
| # | Critère | État |
|---|---|---|
| 1 | Référentiel 36 compétences, graphe sans cycle | ✅ |
| 2 | Conjugueur, tests unitaires | ✅ 6/6 |
| 3 | analyser / planifier / valider / rendre | ✅ testés sur Q00 simulé → plan Q01 (`tests/simuler.py`). L'enchaînement Q01 → Q02 sera vérifié à la première vraie quinzaine |
| 4 | Q00 forme A, portes A/B/C | ✅ (formes B et C : avant fin Q03) |
| 5 | Guide parent ≤ 4 pages | ✅ 3 pages, inclus dans chaque document |
| 6 | saisie.html hors ligne, export | ✅ (Chrome sans affichage : 182/182 items) |
| 7 | Skills | ✅ proposés |

---

## 14. Points ouverts

Réglés : démarrage le 30/11/2026 ; saisie quotidienne.

Encore ouverts :
0. Confirmer la liste T1 du §2.3 (idéalement avec le cahier de leçons). Par défaut, la répartition proposée s'applique.
1. Alignement sur les leçons en classe : mécanisme `forcer` disponible, non utilisé tant que le parent ne le demande pas.
2. **(v1.8, en cours) Optimiser pour la tablette Samsung** (écran d’environ 800 px de large, portrait et paysage) : le site est aujourd’hui calé sur une colonne de 640 px, pensée pour le téléphone. À prévoir : largeur de colonne adaptée, cartes de chaleur et tableaux sans défilement horizontal inutile, zones tactiles d’au moins 44 px, lecture audio de la dictée vérifiée sur Chrome Android. Vérifier toutes les pages (enfant, jour, correction, progrès, parent) aux deux orientations.
