#!/usr/bin/env python3
"""Étiquetage des items dans la hiérarchie de notation (referentiel/taxonomie.json).
  python3 scripts/noeuds.py etiqueter quinzaines/Q00-diagnostic/items.json  -> écrit <items>.noeuds.json (id -> feuille, seulement les items affinés)
  python3 scripts/noeuds.py score quinzaines/Q00-diagnostic/items.json resultats.json -> arbre des scores (JSON sur stdout)
Les items sans entrée dans le fichier .noeuds.json prennent la feuille de leur compétence."""
import json, os, sys
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(RACINE, "scripts"))
import conjugueur as cj

def charger(p): return json.load(open(p, encoding="utf-8"))
TAXO = charger(os.path.join(RACINE, "referentiel", "taxonomie.json"))["noeuds"]
PAR_ID = {n["id"]: n for n in TAXO}
DEFAUT = {c: n["id"] for n in TAXO for c in n.get("competences", [])}
VERBES = charger(os.path.join(RACINE, "referentiel", "verbes.json"))

def _formes():
    idx = {}
    tous = list(VERBES["ER"]) + list(VERBES["AUX"]) + list(getattr(cj, "_INST", {}).keys()) + list(VERBES["IR"])
    for v in tous:
        try: fs = cj.conjugue(v, "present")
        except Exception: continue
        for f in fs: idx.setdefault(f, v)
    return idx
FORMES = _formes()
INST = set(getattr(cj, "_INST", {}).keys()) | set(VERBES.get("ER_INSTABLES", []))

def categorie(verbe):
    if verbe in ("être", "avoir", "aller"): return "V.PRES.AUX"
    if verbe in INST: return "V.PRES.INST"
    if verbe.endswith(("cer", "ger")): return "V.PRES.CG"
    if verbe.endswith("ir"): return "V.PRES.IR"
    return "V.PRES.ER"

def verbe_de(it):
    if it.get("verbe"): return it["verbe"]
    for k in ("cible",):
        if it.get(k) and it[k].lower() in FORMES: return FORMES[it[k].lower()]
    for r in it.get("reponses", []):
        if r.lower() in FORMES: return FORMES[r.lower()]
    return None

def feuille(it, noeuds=None):
    if noeuds and it["id"] in noeuds: return noeuds[it["id"]]
    if it.get("noeud"): return it["noeud"]
    if it["competence"] == "V-PR1":
        v = verbe_de(it)
        if v: return categorie(v)
    return DEFAUT.get(it["competence"])

def items(doc): return [it for j in doc["jours"] for b in j["blocs"] for it in b["items"]]

def etiqueter(chemin):
    doc = charger(chemin); out = {}
    for it in items(doc):
        if it["competence"] == "V-PR1": out[it["id"]] = feuille(it)
    cible = chemin.replace(".json", ".noeuds.json")
    json.dump(out, open(cible, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    from collections import Counter
    print(cible, dict(Counter(out.values())))

def actives():
    comps = charger(os.path.join(RACINE, "referentiel", "competences.json"))["competences"]
    per = charger(os.path.join(RACINE, "referentiel", "perimetre.json"))
    c = comps.items() if isinstance(comps, dict) else [(x["code"], x) for x in comps]
    s = {k for k, x in c if x["periode"] in per["actif"]} | set(per.get("forcees_actives", []))
    return s - set(per.get("verrouillees", []))

def score(chemin_items, chemin_res):
    doc, res = charger(chemin_items), charger(chemin_res)
    etat = {r["id"]: r["etat"] for r in res["items"]}
    noeuds = {}
    p = chemin_items.replace(".json", ".noeuds.json")
    if os.path.exists(p): noeuds = charger(p)
    stat = {n["id"]: {"j": 0, "n": 0} for n in TAXO}
    for it in items(doc):
        e = etat.get(it["id"])
        if e not in ("juste", "faux"): continue
        f = feuille(it, noeuds)
        while f:
            stat[f]["n"] += 1; stat[f]["j"] += e == "juste"
            f = PAR_ID[f]["parent"]
    act = actives()
    vu = lambda n: any(c in act for c in n.get("competences", []) + n.get("via", [])) or any(vu(x) for x in TAXO if x["parent"] == n["id"])
    out = [{"id": n["id"], "parent": n["parent"], "nom": n["nom"], "vu_en_classe": vu(n), **stat[n["id"]]} for n in TAXO]
    print(json.dumps(out, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) >= 2 and a[0] == "etiqueter": etiqueter(a[1])
    elif len(a) >= 3 and a[0] == "score": score(a[1], a[2])
    else: print(__doc__)
