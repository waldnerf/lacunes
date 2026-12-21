"""Met le référentiel à jour d'après les cours vus en classe (referentiel/cours-classe.json) : idempotent.
- competence V-PR3 (verbes en -dre, courir, pronominaux) ; noeuds V.PRES.DRE / YER / PRON / IRR
- périmètre : V-PR2 (verbes en -ir, fiche E6) et G-FEMX (féminin des noms et adjectifs, fiche O5) débloqués."""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def lire(p): return json.load(open(os.path.join(R, p), encoding="utf8"))
def ecrire(p, o, indent=2): json.dump(o, open(os.path.join(R, p), "w", encoding="utf8"), ensure_ascii=False, indent=indent)

# --- compétences
c = lire("referentiel/competences.json")
if not any(x["code"] == "V-PR3" for x in c["competences"]):
    i = next(k for k, x in enumerate(c["competences"]) if x["code"] == "V-PR2") + 1
    c["competences"].insert(i, {
        "code": "V-PR3", "famille": "V", "niveau": "A", "periode": "T1",
        "libelle": "présent des verbes en -dre, de courir et des verbes pronominaux",
        "regle_enfant": "-dre : je prends, nous prenons, ils prennent ; j'entends, ils entendent (le d reste). Pronominal : un pronom toujours devant le verbe (me, te, se, nous, vous, se).",
        "test_substitution": "je prends, tu prends, il prend, nous prenons, vous prenez, ils prennent ; je me lave, tu te laves, il se lave",
        "exemples": ["ils apprennent", "ils répondent", "je me lève"],
        "pieges": ["apprendre : on perd le d et on double le n à ils ; répondre : le d reste partout."],
        "formats": ["R", "C", "P"], "prerequis": ["V-PR1"], "frequence": 2, "erreurs_typiques": ["E-TERM", "E-RAD"]})
    c["date"] = "2026-12-21"
    ecrire("referentiel/competences.json", c)
a = lire("app/data/competences.json")
a["competences"].setdefault("V-PR3", {"famille": "V", "libelle": "présent des verbes en -dre, courir, pronominaux", "periode": "T1"})
ecrire("app/data/competences.json", a, 1)

# --- taxonomie
t = lire("referentiel/taxonomie.json")
ids = {n["id"] for n in t["noeuds"]}
neufs = [
 {"id": "V.PRES.YER", "parent": "V.PRES", "nom": "Verbes en -yer", "aide": "nettoyer, envoyer, appuyer (y devient i)", "via": ["V-PR1"]},
 {"id": "V.PRES.DRE", "parent": "V.PRES", "nom": "Verbes en -dre", "aide": "prendre, apprendre, entendre, répondre", "via": ["V-PR3"]},
 {"id": "V.PRES.IRR", "parent": "V.PRES", "nom": "Autres verbes du 3e groupe", "aide": "courir…", "via": ["V-PR3"]},
 {"id": "V.PRES.PRON", "parent": "V.PRES", "nom": "Verbes pronominaux", "aide": "se laver, se lever, s'habiller", "via": ["V-PR3"]},
]
pos = next(k for k, n in enumerate(t["noeuds"]) if n["id"] == "V.PRES.IR") + 1
for n in reversed(neufs):
    if n["id"] not in ids: t["noeuds"].insert(pos, n)
ecrire("referentiel/taxonomie.json", t); ecrire("app/data/taxonomie.json", t)

# --- périmètre
p = lire("referentiel/perimetre.json")
for k in ("V-PR2", "G-FEMX"):
    if k not in p["forcees_actives"]: p["forcees_actives"].append(k)
p["maj_le"] = "2026-12-21"
p["note"] = ("T1 = matière avant Noël. Conjugaison : seulement le présent (verbes en -er, -cer/-ger, radical changeant, -yer, -ir, -dre, courir, pronominaux, être/avoir/aller). "
             "Imparfait, passé composé, futur proche et reconnaissance du temps verrouillés le 2026-12-06. V-PR2 et G-FEMX débloqués le 2026-12-21 d'après les fiches du cahier (E6, O5).")
ecrire("referentiel/perimetre.json", p); ecrire("app/data/perimetre.json", p)

# --- verbes
v = lire("referentiel/verbes.json")
v.setdefault("DRE", ["prendre", "apprendre", "comprendre", "entendre", "répondre", "attendre", "descendre", "vendre", "perdre", "rendre"])
v.setdefault("PRON", ["se laver", "se lever", "s'habiller", "se coucher", "se réveiller", "se dépêcher"])
v.setdefault("IRR3", ["courir"])
for x in ("appuyer", "essuyer", "ennuyer"):
    if x not in v["ER_INSTABLES"]: v["ER_INSTABLES"].append(x)
ecrire("referentiel/verbes.json", v)
print("référentiel à jour")
