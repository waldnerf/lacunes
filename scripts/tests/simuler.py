"""Test de bout en bout (critère d'acceptation 3) dans une copie jetable du dossier.
python3 scripts/tests/simuler.py  -> copie dans /tmp/lacunes-sim, simule Q00, analyse, planifie Q01."""
import json, os, random, shutil, subprocess, sys

SRC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DST = "/tmp/lacunes-sim"
shutil.rmtree(DST, ignore_errors=True)
shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns("etat"))
os.makedirs(os.path.join(DST, "etat"))
q = os.path.join(DST, "quinzaines", "Q00-diagnostic")
for f in ("resultats.json", "rapport.pdf", "qc.md"):
    if os.path.exists(os.path.join(q, f)):
        os.remove(os.path.join(q, f))
doc = json.load(open(os.path.join(q, "items.json"), encoding="utf-8"))

# profil simulé : fort en reconnaissance, faible en production sur homophones et accords du verbe, imparfait fragile
P_OK = {"R": .9, "C": .75, "P": .55}
FAIBLES = {"H-SON": .2, "H-ON": .3, "G-SV2": .2, "V-IMP": .3, "H-ER": .4}
rnd = random.Random(42)
items = []
for j in doc["jours"]:
    for b in j["blocs"]:
        for it in b["items"]:
            p = FAIBLES.get(it["competence"], P_OK[it["format"]]) if it["format"] != "R" else .9
            ok = rnd.random() < p
            r = {"id": it["id"], "etat": "juste" if ok else "faux"}
            if not ok and it["format"] == "P":
                c = it["cible"]
                r["ecrit"] = {"sont": "son", "ont": "on", "On": "Ont", "rangé": "ranger"}.get(c, c[:-1] if len(c) > 3 else c + "s")
            items.append(r)
res = {"quinzaine": "Q00", "version_items": "v2", "saisi_le": "2026-12-06",
       "jours": [{"jour": n, "faite": True, "duree_min": 26, "humeur": "😐", "mots_rates": ["guerrier"] if n == 1 else []} for n in range(1, 8)],
       "items": items}
json.dump(res, open(os.path.join(q, "resultats.json"), "w", encoding="utf-8"), ensure_ascii=False)
fr = os.path.join(DST, "scripts", "fr.py")
for cmd in (["analyser", q], ["planifier", "--debut", "2026-12-07"]):
    out = subprocess.run([sys.executable, fr] + cmd, capture_output=True, text=True)
    print(out.stdout, out.stderr[-2000:])
plan = json.load(open(os.path.join(DST, "quinzaines", "Q01", "plan.json"), encoding="utf-8"))
for j in plan["jours"]:
    print(j["jour"], j["type"], j["theme"], j["fiches"], [(b["competences"], b["format"], b["type"], b["nb_items"]) for b in j["blocs"]])
