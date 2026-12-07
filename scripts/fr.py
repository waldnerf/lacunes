#!/usr/bin/env python3
"""Point d'entrée du système « lacunes » (voir SPEC.md).

  python3 scripts/fr.py valider   quinzaines/Q01        # porte A
  python3 scripts/fr.py rendre    quinzaines/Q01        # PDF + saisie.html
  python3 scripts/fr.py analyser  quinzaines/Q00-diagnostic   # résultats -> état + rapport
  python3 scripts/fr.py planifier [--debut AAAA-MM-JJ] [--forcer X,Y] [--exclure Z]  # -> quinzaines/Qnn/plan.json

Bibliothèque standard uniquement (pyspellchecker facultatif pour A-10). Rendu PDF : Chrome sans affichage.
"""
import argparse, datetime as dt, hashlib, html, json, os, re, shutil, subprocess, sys, unicodedata

VERSION_SCRIPTS = "1.1"
ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
sys.path.insert(0, ICI)
import conjugueur as cj  # noqa: E402

FORMATS = ["R", "C", "P"]
POIDS_FORMAT = {"R": 0.2, "C": 0.3, "P": 0.5}
TEMPS_ITEM = {"R-QCM": 15, "R-ID": 20, "R-TRI": 10, "C-TROU": 25, "C-TAB": 15, "P-LIBRE": 60, "PHONO": 15}
TEMPS_LABEL = {"present": "présent", "imparfait": "imparfait", "futur": "futur simple", "conditionnel": "conditionnel",
               "passe_compose": "passé composé", "futur_proche": "futur proche", "imperatif": "impératif"}
THEMES = ["sport", "chevaliers", "Romains", "animaux", "pays"]
PRENOMS_INTERDITS = []  # le parent peut ajouter le prénom de l'enfant ici : il ne doit jamais apparaître


# ----------------------------------------------------------------------------- utilitaires
def lire(p, defaut=None):
    if not os.path.exists(p):
        return defaut
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def ecrire(p, obj):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)


def ref():
    r = lire(os.path.join(RACINE, "referentiel", "competences.json"))
    return {c["code"]: c for c in r["competences"]}, r


def perimetre():
    return lire(os.path.join(RACINE, "referentiel", "perimetre.json"))


def actives(comps, per=None):
    per = per or perimetre()
    s = {k for k, c in comps.items() if c["periode"] in per["actif"]}
    s |= set(per.get("forcees_actives", []))
    s -= set(per.get("verrouillees", []))
    return s


def norm(s):
    s = unicodedata.normalize("NFC", s.strip().lower())
    return re.sub(r"[^\w' -]", "", s)


def mots(texte):
    return re.findall(r"[A-Za-zÀ-ÿœŒæÆ'’-]+", texte.replace("’", "'"))


def tous_items(doc):
    for j in doc["jours"]:
        for b in j["blocs"]:
            for it in b["items"]:
                yield j, b, it


def nb_mots(texte):
    return len([m for m in re.split(r"\s+", texte.strip()) if re.search(r"\w", m)])


def empreinte(t):
    return hashlib.sha1(norm(t).encode()).hexdigest()[:12]


def texte_item(it, b=None):
    if it["type"] in ("R-QCM", "R-ID", "C-TROU"):
        return it.get("enonce", "")
    return ""


def duree_jour(j):
    s = 0
    for b in j["blocs"]:
        t = b["type"]
        if t == "P-DICT":
            s += 8 * nb_mots(b["texte"]) + 60
        elif t == "P-REEC":
            s += 60 * len(b.get("phrases", []))
        else:
            s += TEMPS_ITEM.get(t, 20) * len(b["items"])
    return s / 60


# ----------------------------------------------------------------------------- PORTE A
def valider(qdir, strict=True):
    comps, _ = ref()
    per = perimetre()
    act = actives(comps, per)
    verbes = lire(os.path.join(RACINE, "referentiel", "verbes.json"))
    doc = lire(os.path.join(qdir, "items.json"))
    plan = lire(os.path.join(qdir, "plan.json"))
    E, W = [], []  # erreurs bloquantes, avertissements

    # A-1 schéma, ids, codes, graphe
    ids = set()
    for j, b, it in tous_items(doc):
        for champ in ("id", "competence", "format", "type", "reponses"):
            if champ not in it:
                E.append(f"A-1 {it.get('id','?')} : champ manquant « {champ} »")
        if it["id"] in ids:
            E.append(f"A-1 id en double : {it['id']}")
        ids.add(it["id"])
        if it["competence"] != "PHONO":
            c = comps.get(it["competence"])
            if not c:
                E.append(f"A-1 {it['id']} : compétence inconnue {it['competence']}")
            elif it["format"] not in c["formats"]:
                E.append(f"A-1 {it['id']} : format {it['format']} non autorisé pour {it['competence']}")
    vus, pile = set(), set()

    def cycle(k):
        if k in pile:
            return True
        if k in vus:
            return False
        pile.add(k)
        r = any(cycle(p) for p in comps[k]["prerequis"] if p in comps)
        pile.discard(k); vus.add(k)
        return r
    if any(cycle(k) for k in comps):
        E.append("A-1 le graphe des prérequis contient un cycle")

    # A-2 respect du plan (quinzaines)
    if plan:
        attendu, obtenu = {}, {}
        for pj in plan["jours"]:
            for pb in pj["blocs"]:
                for c in pb["competences"]:
                    k = (c, pb["format"]); attendu[k] = attendu.get(k, 0) + pb["nb_items"] / len(pb["competences"])
        for _, _, it in tous_items(doc):
            k = (it["competence"], it["format"]); obtenu[k] = obtenu.get(k, 0) + 1
        for k, n in attendu.items():
            o = obtenu.get(k, 0)
            if abs(o - n) > max(1, 0.1 * n):
                E.append(f"A-2 {k[0]}/{k[1]} : {o} items, plan = {n:.0f}")

    # A-3 composition du bilan / couverture du diagnostic
    cpt = {}
    for j, b, it in tous_items(doc):
        if doc["type"] == "diagnostic" or j["jour"] == 14:
            k = (it["competence"], it["format"]); cpt[k] = cpt.get(k, 0) + 1
    if doc["type"] == "diagnostic":
        for k in sorted(act):
            for f in comps[k]["formats"]:
                mini = 4 if (k == "V-TPS") else 2
                if cpt.get((k, f), 0) < mini:
                    E.append(f"A-3 diagnostic : {k}/{f} mesuré {cpt.get((k, f), 0)} fois (min {mini})")
    elif plan:
        for k in plan["focus"]:
            for f in comps[k]["formats"]:
                if cpt.get((k, f), 0) < 3:
                    E.append(f"A-3 bilan : focus {k}/{f} = {cpt.get((k, f), 0)} item(s) (min 3)")
        for k in plan["secondaires"]:
            for f in [x for x in ("C", "P") if x in comps[k]["formats"]]:
                if cpt.get((k, f), 0) < 2:
                    E.append(f"A-3 bilan : secondaire {k}/{f} = {cpt.get((k, f), 0)} (min 2)")

    # A-4 cohérence des items
    for j, b, it in tous_items(doc):
        t = it["type"]
        if t == "C-TROU" and it["enonce"].count("___") != 1:
            E.append(f"A-4 {it['id']} : il faut exactement un ___")
        if t == "R-QCM":
            if it["enonce"].count("{}") > 1:
                E.append(f"A-4 {it['id']} : plusieurs {{}}")
            if it["reponses"][0] not in it["options"] or len(set(it["options"])) != len(it["options"]):
                E.append(f"A-4 {it['id']} : réponse absente des options ou options en double")
        if t == "P-DICT":
            occ = [m.start() for m in re.finditer(r"(?<![\wÀ-ÿ'])" + re.escape(it["cible"]) + r"(?![\wÀ-ÿ])", b["texte"])]
            if len(occ) < it.get("occurrence", 1):
                E.append(f"A-4 {it['id']} : « {it['cible']} » introuvable (occurrence {it.get('occurrence',1)}) dans la dictée")
        if t == "P-REEC":
            ph = {p["id"]: p for p in b["phrases"]}.get(it["phrase"])
            if not ph or it["cible"] not in ph["reponse"]:
                E.append(f"A-4 {it['id']} : cible « {it['cible']} » absente de la réponse de la phrase {it.get('phrase')}")
        if t == "R-ID" and it["reponses"][0] not in it["enonce"]:
            E.append(f"A-4 {it['id']} : le verbe à souligner n'est pas dans la phrase")

    # A-5 conjugaison
    for j, b, it in tous_items(doc):
        if it["type"] == "C-TAB":
            try:
                f = cj.forme(it["verbe"], it["temps"], it["personne"])
                if f != it["reponses"][0]:
                    E.append(f"A-5 {it['id']} : {it['verbe']} {it['temps']} {it['personne']} = « {f} », pas « {it['reponses'][0]} »")
            except Exception as e:  # verbe non couvert
                W.append(f"A-5 {it['id']} : non vérifiable ({e})")

    # A-6 (pluriels particuliers) : seulement si G-PLX actif
    # A-7 durées
    for j in doc["jours"]:
        d = duree_jour(j)
        lo, hi = (15, 30) if doc["type"] == "diagnostic" else (11, 21)  # hors 9 min fixes (Leitner, rappel, correction)
        if not (lo <= d <= hi):
            E.append(f"A-7 jour {j['jour']} : durée estimée {d:.0f} min hors de [{lo};{hi}]")

    # A-8 répétitions
    vus = {}
    for j, b, it in tous_items(doc):
        t = texte_item(it)
        if t:
            h = empreinte(t)
            if h in vus:
                E.append(f"A-8 {it['id']} : même énoncé que {vus[h]}")
            vus[h] = it["id"]
    for q in anciennes_quinzaines(qdir, 2):
        for _, _, it in tous_items(lire(os.path.join(q, "items.json"))):
            t = texte_item(it)
            if t and empreinte(t) in vus:
                E.append(f"A-8 {vus[empreinte(t)]} : énoncé déjà utilisé dans {os.path.basename(q)}")

    # A-9 longueur, prénoms
    for j, b, it in tous_items(doc):
        t = texte_item(it)
        if t and nb_mots(t.replace("{}", "x").replace("___", "x")) > 15:
            E.append(f"A-9 {it['id']} : phrase de plus de 15 mots")
    for j in doc["jours"]:
        for b in j["blocs"]:
            if b["type"] == "P-DICT":
                for ph in re.split(r"[.!?]", b["texte"]):
                    if nb_mots(ph) > 25:
                        E.append(f"A-9 jour {j['jour']} : phrase de dictée > 25 mots")
    tout_texte = json.dumps(doc, ensure_ascii=False)
    for p in PRENOMS_INTERDITS:
        if re.search(r"\b" + re.escape(p) + r"\b", tout_texte):
            E.append(f"A-9 prénom interdit présent : {p}")

    # textes vus par l'enfant (énoncés, dictées, phrases), hors consignes
    textes, distracteurs = [], []
    for j in doc["jours"]:
        for b in j["blocs"]:
            if b["type"] == "P-DICT":
                textes.append((f"J{j['jour']}-{b['id']}", b["texte"]))
            for p in b.get("phrases", []):
                textes.append((f"J{j['jour']}-{b['id']}-{p['id']}", p["enonce"] + " " + p["reponse"]))
            for it in b["items"]:
                t = texte_item(it)
                if t:
                    rep = it["reponses"][0]
                    plein = t.replace("{}", rep) if "{}" in t else t.replace("___", rep)
                    if it["type"] == "C-TROU" and len(rep) <= 2:  # trou dans un mot : on recolle le mot
                        plein = t.replace("___", rep)
                    textes.append((it["id"], plein.replace("**", "")))
                    if it["type"] == "R-QCM" and it["competence"] != "V-TPS":
                        distracteurs.append((it["id"], " ".join(o for o in it["options"] if o != rep)))
                if it["type"] == "C-TAB":
                    textes.append((it["id"], it["reponses"][0]))

    # A-10 dictionnaire (avertissement)
    try:
        from spellchecker import SpellChecker
        sp = SpellChecker(language="fr")
        inconnus = {}
        for src, t in textes:
            for m in mots(t):
                if m[0].isupper() and src.count("-") >= 2 and not t.startswith(m):
                    continue  # nom propre
                for part in m.lower().replace("-", " ").split():
                    if "'" in part and part.split("'")[0] in ("l", "d", "j", "n", "s", "c", "qu", "m", "t"):
                        part = part.split("'", 1)[1]
                    if len(part) > 2 and part in sp.unknown([part]):
                        inconnus.setdefault(part, src)
        for m, src in sorted(inconnus.items()):
            W.append(f"A-10 mot inconnu du dictionnaire : « {m} » ({src}) — à vérifier en porte B")
        # A-12 : aucun mot inventé (règle bloquante) — toute cible PHONO doit exister en français
        for j, b_, it in tous_items(doc):
            if it["competence"] == "PHONO" and sp.unknown([it["cible"].lower()]):
                E.append(f"A-12 {it['id']} : « {it['cible']} » n'existe pas dans le dictionnaire (aucun mot inventé)")
    except ImportError:
        W.append("A-10 pyspellchecker absent : contrôle dictionnaire sauté")

    # A-11 périmètre
    for j, b, it in tous_items(doc):
        if it["competence"] != "PHONO" and it["competence"] not in act:
            E.append(f"A-11 {it['id']} : compétence verrouillée {it['competence']}")
    interdits = {}
    temps_verrouilles = []
    if "V-FUT" not in act: temps_verrouilles.append("futur")
    if "V-CND" not in act: temps_verrouilles.append("conditionnel")
    temps_verrouilles.append("passe_simple")
    for v in verbes["ER"] + verbes["AUX"]:
        for f in cj.toutes_formes(v, temps_verrouilles):
            interdits[f] = f"{v} ({'/'.join(temps_verrouilles)})"
    if "V-PR2" not in act:
        for v in verbes["IR"]:
            for f in cj.toutes_formes(v, ["present", "imparfait", "futur", "conditionnel", "passe_simple"]) | {cj.participe(v)}:
                interdits[f] = f"{v} (verbe en -ir, V-PR2 verrouillée)"
    irr = set(verbes["IRR_FORMES"]) if "V-IRR" not in act else set()
    for src, t in textes + distracteurs:
        for m in mots(t):
            ml = m.lower()
            if ml in interdits:
                E.append(f"A-11 {src} : « {m} » = forme verrouillée {interdits[ml]}")
            elif ml in irr:
                W.append(f"A-11 {src} : « {m} » ressemble à un verbe irrégulier (V-IRR verrouillée) — vérifier")

    rapport = ["## Porte A — " + dt.datetime.now().strftime("%Y-%m-%d %H:%M"),
               f"Résultat : {'✅ OK' if not E else '❌ ÉCHEC'} — {len(E)} erreur(s), {len(W)} avertissement(s)", ""]
    rapport += [f"- ❌ {e}" for e in E] + [f"- ⚠️ {w}" for w in W]
    with open(os.path.join(qdir, "qc.md"), "a", encoding="utf-8") as f:
        f.write("\n".join(rapport) + "\n\n")
    print("\n".join(rapport))
    print("Durées estimées : " + ", ".join(f"J{j['jour']}={duree_jour(j):.0f} min" for j in doc["jours"]))
    return not E


def anciennes_quinzaines(qdir, n):
    base = os.path.dirname(os.path.abspath(qdir))
    moi = os.path.basename(os.path.abspath(qdir))
    qs = sorted(d for d in os.listdir(base) if d.startswith("Q") and d != moi and d < moi
                and os.path.exists(os.path.join(base, d, "items.json")))
    return [os.path.join(base, d) for d in qs[-n:]]


# ----------------------------------------------------------------------------- RENDU
CSS = """
@page { size: A4; margin: 14mm 15mm 14mm 15mm; @bottom-center { content: "page " counter(page) " / " counter(pages); font-size: 8pt; color: #8a93a6; } }
.partie + .partie { break-before: page; }
* { box-sizing: border-box; }
body { font-family: 'Open Sans', 'DejaVu Sans', sans-serif; color: #1d2433; font-size: 13.5pt; line-height: 1.45; margin: 0; }
.page { page-break-after: always; }
.page:last-child { page-break-after: auto; }
header.jour { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #2f6db5; padding-bottom: 4mm; margin-bottom: 5mm; }
header.jour h1 { font-size: 20pt; margin: 0; color: #2f6db5; }
header.jour .sous { font-size: 11pt; color: #5a6478; }
.temps { border: 2px solid #2f6db5; border-radius: 6px; padding: 2mm 4mm; font-size: 11pt; }
.bloc { margin-bottom: 6mm; break-inside: avoid; }
.bloc h2 { font-size: 14pt; margin: 0 0 2mm 0; color: #1d2433; }
.bloc h2 .num { display: inline-block; background: #2f6db5; color: #fff; border-radius: 50%; width: 8mm; height: 8mm; text-align: center; line-height: 8mm; font-size: 12pt; margin-right: 2mm; }
.consigne { font-style: italic; color: #3c475c; margin-bottom: 2mm; }
.ligne { border-bottom: 1px solid #9aa6bb; height: 11mm; }
.items { margin: 0; padding-left: 10mm; }
.items li { margin: 1.6mm 0; }
.opt { display: inline-block; border: 1.5px solid #9aa6bb; border-radius: 4mm; padding: 0 3mm; margin: 0 1.2mm; }
.opts-liste .opt { margin: 1mm 3mm 1mm 0; }
.trou.court { min-width: 11mm; margin: 0 0.5mm; }
.trou { display: inline-block; min-width: 30mm; border-bottom: 1.5px solid #1d2433; height: 1.1em; }
.aide { color: #6c7891; font-size: 11pt; }
.cols2 { columns: 2; column-gap: 12mm; }
.phono li { height: 11mm; border-bottom: 1px solid #9aa6bb; margin: 0 0 1mm 0; }
table.tab { border-collapse: collapse; width: 100%; font-size: 12.5pt; }
table.tab td, table.tab th { border: 1px solid #9aa6bb; padding: 2mm 3mm; height: 12mm; }
table.tab th { background: #eef3fa; text-align: left; font-size: 11pt; }
.reec .phrase { margin: 2mm 0 1mm 0; }
.fiche { border: 2px dashed #e0a100; background: #fff8e1; border-radius: 4mm; padding: 3mm 5mm; margin-bottom: 5mm; }
/* corrigé compact */
.corr { font-size: 8.6pt; line-height: 1.3; }
.corr .ch { font-size: 10.5pt; border-bottom: 2px solid #2f6db5; padding-bottom: 1.5mm; margin-bottom: 2mm; color: #2f6db5; }
.corr .how { color: #5a6478; font-size: 8pt; margin: 0 0 1.5mm 0; }
.corr .dj { background: #eef3fa; border-left: 3px solid #2f6db5; padding: 0.8mm 2mm; margin: 3.5mm 0 1.2mm 0; font-size: 9.2pt; break-after: avoid; display: flex; }
.corr .dj .dm { margin-left: auto; color: #6c7891; }
.corr .cb { margin: 0 0 1.6mm 0; break-inside: avoid; }
.corr .ct { font-weight: 700; font-size: 8.4pt; color: #3c475c; margin-bottom: 0.4mm; }
.corr .cn { display: inline-block; background: #2f6db5; color: #fff; border-radius: 50%; width: 3.6mm; height: 3.6mm; line-height: 3.6mm; text-align: center; font-size: 6.6pt; margin-right: 1.5mm; vertical-align: 0.2mm; }
.corr .ans { columns: 4; column-gap: 3mm; }
.corr .ans.c3 { columns: 3; }
.corr .a { display: block; break-inside: avoid; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.corr .a b { display: inline-block; width: 5mm; color: #8a93a6; font-weight: 400; text-align: right; margin-right: 1.2mm; font-size: 7.4pt; }
.corr .rep { color: #0b7a3b; font-weight: 700; }
.corr .rr { margin: 0.3mm 0; }
.corr .rr b { color: #8a93a6; font-weight: 400; margin-right: 1mm; }
.corr .just { color: #6c7891; font-size: 7.8pt; }
.corr .dic { border: 1px solid #c7d0de; border-radius: 1.5mm; padding: 1.2mm 2.2mm; background: #fbfcfe; font-size: 9.2pt; line-height: 1.55; }
.corr .cible { background: #ffe58a; border-radius: 2px; padding: 0 1px; }
.corr .cible sup { color: #b25a00; font-size: 6.4pt; }
table.rap { border-collapse: collapse; width: 100%; font-size: 8.3pt; }
table.rap { table-layout: fixed; }
table.rap td:first-child, table.rap td:last-child { white-space: normal; }
table.rap td, table.rap th { border-bottom: 1px solid #dde3ec; padding: 0.45mm 1.5mm; white-space: nowrap; text-align: left; line-height: 1.25; }
table.rap th { background: #eef3fa; }
.encadre { border: 1px solid #c7d0de; border-radius: 3mm; padding: 3mm 5mm; margin-bottom: 4mm; background: #f6f8fb; }
"""


def md_gras(t):
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(t))


def date_jour(doc, n):
    d0 = dt.date.fromisoformat(doc["date_debut"])
    d = d0 + dt.timedelta(days=n - 1)
    js = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"][d.weekday()]
    ms = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"][d.month - 1]
    return f"{js} {d.day} {ms}"


def pronom_affiche(it):
    p = it["personne"]
    rep = it["reponses"][0]
    if p == "je" and rep[0] in "aeéèêiouh":
        return "j'"
    return p


def rendu_bloc_eleve(b, num, comps):
    t = b["type"]
    h = [f'<div class="bloc"><h2><span class="num">{num}</span>{html.escape(b["titre"])}</h2>',
         f'<div class="consigne">{html.escape(b["consigne"])}</div>']
    if t == "PHONO":
        h.append('<ol class="items cols2 phono">' + "".join("<li></li>" for _ in b["items"]) + "</ol>")
    elif t == "P-DICT":
        h.append("".join('<div class="ligne"></div>' for _ in range(b.get("lignes", 8))))
    elif t == "R-QCM":
        h.append('<ol class="items">')
        for it in b["items"]:
            ordre = it["options"] if it["competence"] == "V-TPS" else sorted(
                it["options"], key=lambda o: hashlib.sha1((it["id"] + o).encode()).hexdigest())  # mélange déterministe
            ops = "".join(f'<span class="opt">{html.escape(o)}</span>' for o in ordre)
            if "{}" in it["enonce"] and all(len(o) <= 14 for o in it["options"]):
                parts = it["enonce"].split("{}")
                h.append(f"<li>{md_gras(parts[0])}({ops}){md_gras(parts[1])}</li>")
            else:
                e = it["enonce"].replace("{}", "……")
                h.append(f'<li>{md_gras(e)}<div class="opts-liste">{ops}</div></li>')
        h.append("</ol>")
    elif t == "R-ID":
        h.append('<ol class="items">' + "".join(f"<li style='letter-spacing:.3px'>{html.escape(it['enonce'])}</li>" for it in b["items"]) + "</ol>")
    elif t == "C-TROU":
        h.append('<ol class="items">')
        for it in b["items"]:
            court = len(it["reponses"][0]) <= 2 and not it["enonce"].startswith("___") and re.search(r"\w___|___\w", it["enonce"])
            e = html.escape(it["enonce"]).replace("___", f'<span class="trou{" court" if court else ""}"></span>')
            aide = f' <span class="aide">({html.escape(it["aide"])})</span>' if it.get("aide") else ""
            h.append(f"<li>{e}{aide}</li>")
        h.append("</ol>")
    elif t == "C-TAB":
        h.append('<table class="tab"><tr><th>Verbe</th><th>Temps</th><th style="width:55%">Écris la forme</th></tr>')
        for it in b["items"]:
            h.append(f"<tr><td>{html.escape(it['verbe'])}</td><td>{TEMPS_LABEL[it['temps']]}</td>"
                     f"<td>{html.escape(pronom_affiche(it))} ……………………………</td></tr>")
        h.append("</table>")
    elif t == "P-REEC":
        for i, p in enumerate(b["phrases"], 1):
            h.append(f'<div class="reec"><div class="phrase">{i}. <i>{html.escape(p["consigne"])}</i> {html.escape(p["enonce"])}</div>'
                     '<div class="ligne"></div></div>')
    h.append("</div>")
    return "\n".join(h)


def surligne_dictee(texte, items):
    """Renvoie le texte HTML avec les cibles surlignées et numérotées."""
    spans = []
    for n, it in enumerate(items, 1):
        occ = [m for m in re.finditer(r"(?<![\wÀ-ÿ'])" + re.escape(it["cible"]) + r"(?![\wÀ-ÿ])", texte)]
        m = occ[it.get("occurrence", 1) - 1]
        spans.append((m.start(), m.end(), n, it["competence"]))
    spans.sort()
    out, pos = [], 0
    for a, z, n, c in spans:
        if a < pos:
            continue
        out.append(html.escape(texte[pos:a]))
        out.append(f'<span class="cible">{html.escape(texte[a:z])}<sup>{n}</sup></span>')
        pos = z
    out.append(html.escape(texte[pos:]))
    return "".join(out)


def rendu_bloc_corrige(b, num, comps):
    """Corrigé compact : réponses seules, numérotées comme dans le livret (le parent a la feuille de l'enfant sous les yeux)."""
    t = b["type"]
    h = [f'<div class="cb"><div class="ct"><span class="cn">{num}</span>{html.escape(b["titre"])}</div>']
    if t == "P-DICT":
        h.append(f'<div class="dic">{surligne_dictee(b["texte"], b["items"])}</div>')
    elif t == "P-REEC":
        for i, p in enumerate(b["phrases"], 1):
            cibles = [it for it in b["items"] if it["phrase"] == p["id"]]
            h.append(f'<div class="rr"><b>{i}</b> <span class="rep">{html.escape(p["reponse"])}</span> '
                     f'<span class="just">à noter : ' + ", ".join(html.escape(c["cible"]) for c in cibles) + "</span></div>")
    elif t == "PHONO":
        if b.get("consigne_parent"):
            h.append(f'<div class="just">{html.escape(b["consigne_parent"])}</div>')
        h.append('<div class="ans c4">' + "".join(f'<span class="a"><b>{i}</b><span class="rep">{html.escape(it["cible"])}</span></span>' for i, it in enumerate(b["items"], 1)) + "</div>")
    else:
        rep = [" / ".join(it["reponses"]) for it in b["items"]]
        cols = "c3" if max(len(r) for r in rep) > 17 else "c4"
        h.append(f'<div class="ans {cols}">' + "".join(
            f'<span class="a"><b>{i}</b><span class="rep">{html.escape(r)}</span></span>' for i, r in enumerate(rep, 1)) + "</div>")
    h.append("</div>")
    return "".join(h)


def page_html(titre, corps, corrige=False):
    return (f"<!DOCTYPE html><html lang='fr'><head><meta charset='utf-8'><title>{html.escape(titre)}</title>"
            f"<style>{CSS}</style></head><body class='{'corr' if corrige else ''}'>{corps}</body></html>")


def fiche_html(code, comps):
    c = comps[code]
    ex = "".join(f"<li>{html.escape(e)}</li>" for e in c["exemples"])
    return (f'<div class="fiche"><b>📌 À retenir — {html.escape(c["libelle"])}</b><br>{html.escape(c["regle_enfant"])}'
            f'<br><i>Le truc : {html.escape(c["test_substitution"])}</i><ul style="margin:1mm 0">{ex}</ul></div>')


def corps_eleve(doc, comps, jours):
    pages = []
    for j in jours:
        entete = (f'<header class="jour"><div><h1>{"Test de départ" if doc["type"]=="diagnostic" else "Jour "+str(j["jour"])}'
                  f'{" — séance "+str(j["jour"]) if doc["type"]=="diagnostic" else ""}</h1>'
                  f'<div class="sous">{date_jour(doc, j["jour"])} · {html.escape(j["titre"])}</div></div>'
                  f'<div class="temps">⏱ temps : ____ min</div></header>')
        corps = "".join(fiche_html(c, comps) for c in j.get("fiches", []))
        corps += "\n".join(rendu_bloc_eleve(b, i, comps) for i, b in enumerate(j["blocs"], 1))
        pages.append(f'<section class="page">{entete}{corps}</section>')
    return "".join(pages)


def corps_corrige(doc, comps):
    h = ['<div class="corr"><div class="ch"><b>Corrigé parent</b> · ' + html.escape(doc.get("titre", doc["quinzaine"]))
         + f' · {doc["quinzaine"]} · forme {doc.get("forme","-")} · {doc["version_items"]}</div>'
         '<div class="how">Chaque réponse vaut 1 (juste) ou 0 (faux), numérotée comme dans le livret. Dictée : seules les cibles <span class="cible">surlignées</span> '
         'comptent. Les deux graphies de l\'orthographe rectifiée sont justes. Si c\'est faux en dictée, note ce que l\'enfant a écrit dans <i>saisie.html</i>.</div>']
    for n, j in enumerate(doc["jours"]):
        cp = " · ".join(j.get("consignes_parent", [])) if n == 0 else ""
        h.append(f'<div class="dj"><b>Jour {j["jour"]}</b> · {date_jour(doc, j["jour"])} · {html.escape(j["titre"])}'
                 f'<span class="dm">{duree_jour(j):.0f} min</span></div>'
                 + (f'<div class="how">{html.escape(cp)}</div>' if cp else "")
                 + "".join(rendu_bloc_corrige(b, i, comps) for i, b in enumerate(j["blocs"], 1)))
    return "".join(h) + "</div>"


def chrome():
    for c in ("google-chrome", "chromium", "chromium-browser"):
        if shutil.which(c):
            return shutil.which(c)
    raise SystemExit("Chrome introuvable pour le rendu PDF")


def html_vers_pdf(html_txt, pdf):
    tmp = pdf[:-4] + ".tmp.html"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(html_txt)
    subprocess.run([chrome(), "--headless=new", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer",
                    f"--print-to-pdf={pdf}", "file://" + os.path.abspath(tmp)],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.remove(tmp)


def nb_pages(pdf):
    with open(pdf, "rb") as f:
        return len(re.findall(rb"/Type\s*/Page[^s]", f.read()))


def corps_guide():
    return open(os.path.join(ICI, "modeles", "guide.html"), encoding="utf-8").read()


def parties(doc, comps):
    """Les parties du document unique : (titre, pour qui / quand, corps HTML)."""
    p = [("Guide parent", "parent — à lire une fois", corps_guide())]
    if doc["type"] == "diagnostic":
        p.append(("Livret de l'enfant", "enfant — 1 séance par jour", corps_eleve(doc, comps, doc["jours"])))
    else:
        p.append(("Livret de l'enfant (jours 1 à 13)", "enfant — 1 page par jour", corps_eleve(doc, comps, [j for j in doc["jours"] if j["jour"] != 14])))
        p.append(("Bilan du jour 14", "enfant — à garder de côté jusqu'au jour 14", corps_eleve(doc, comps, [j for j in doc["jours"] if j["jour"] == 14])))
    if doc.get("cartes"):
        p.append(("Cartes Leitner", "à imprimer recto-verso et découper", corps_cartes(doc["cartes"][:12])))
    p.append(("Corrigé parent", "parent — ne pas montrer à l'enfant", corps_corrige(doc, comps)))
    return p


def couverture(doc, table):
    d0 = dt.date.fromisoformat(doc["date_debut"])
    d1 = d0 + dt.timedelta(days=len(doc["jours"]) - 1)
    lignes = "".join(f"<tr><td><b>{html.escape(t)}</b></td><td>{a}–{z}</td><td>{html.escape(q)}</td></tr>" for t, q, a, z in table)
    titre = "Test de départ" if doc["type"] == "diagnostic" else f"Quinzaine {doc['quinzaine'][1:]}"
    return (f'<section class="page"><div style="margin-top:30mm;text-align:center">'
            f'<div style="font-size:12pt;color:#5a6478">Remise à niveau · orthographe et conjugaison · 4e primaire</div>'
            f'<h1 style="font-size:30pt;color:#2f6db5;margin:6mm 0">{titre}</h1>'
            f'<div style="font-size:13pt">du {date_jour(doc, 1)} au {date_jour(doc, len(doc["jours"]))} {d1.year}</div></div>'
            f'<table class="tab" style="margin-top:18mm"><tr><th>Partie</th><th style="width:18%">Pages</th><th>Pour qui / quand</th></tr>{lignes}</table>'
            f'<div class="encadre" style="margin-top:8mm">Saisie des résultats : ouvrir <b>saisie.html</b> (même dossier que ce document), '
            f'1 à 2 minutes par jour.</div>'
            f'<div class="just" style="margin-top:4mm">{doc["quinzaine"]} · {doc["version_items"]} · forme {doc.get("forme", "-")}</div></section>')


def document_html(doc, comps):
    ps = parties(doc, comps)
    # 1) mesure des pages de chaque partie (rendue seule, même CSS)
    table, page = [], 2
    for i, (titre, qui, corps) in enumerate(ps):
        if titre == "Cartes Leitner" and page % 2 == 0:  # recto sur une page impaire pour l'impression recto-verso
            blanc = '<section class="page"><div class="just" style="margin-top:120mm;text-align:center">(page laissée blanche pour l\'impression recto-verso des cartes)</div></section>'
            corps = blanc + corps; ps[i] = (titre, qui, corps)
        tmp = os.path.join("/tmp", f"part-{hashlib.sha1(titre.encode()).hexdigest()[:8]}.pdf")
        html_vers_pdf(page_html(titre, corps), tmp)
        n = nb_pages(tmp); os.remove(tmp)
        table.append((titre, qui, page + (1 if corps.startswith('<section class="page"><div class="just" style="margin-top:120mm') else 0), page + n - 1)); page += n
    return page_html(f"{doc['quinzaine']} — document", f'<div class="partie">{couverture(doc, table)}</div>'
                     + "".join(f'<div class="partie">{c}</div>' for _, _, c in ps)), table, page - 1


def rendre(qdir):
    comps, _ = ref()
    doc = lire(os.path.join(qdir, "items.json"))
    nom = f"{doc['quinzaine']}-document.pdf"
    h, table, total = document_html(doc, comps)
    html_vers_pdf(h, os.path.join(qdir, nom))
    reel = nb_pages(os.path.join(qdir, nom))
    if reel != total:
        print(f"⚠️ pagination : {reel} pages réelles, {total} prévues — vérifier la couverture")
    with open(os.path.join(qdir, "saisie.html"), "w", encoding="utf-8") as f:
        f.write(saisie_html(doc, comps))
    man = lire(os.path.join(qdir, "manifest.json"), {})
    man.update(quinzaine=doc["quinzaine"], version_items=doc["version_items"], version_scripts=VERSION_SCRIPTS,
               version_referentiel=lire(os.path.join(RACINE, "referentiel", "competences.json"))["version"],
               empreinte_items=hashlib.sha1(open(os.path.join(qdir, "items.json"), "rb").read()).hexdigest()[:16],
               document=nom, pages={t: [a, z] for t, _, a, z in table}, rendu_le=dt.datetime.now().isoformat(timespec="seconds"))
    ecrire(os.path.join(qdir, "manifest.json"), man)
    print(f"Rendu OK : {nom} ({reel} pages) + saisie.html")
    for t, q, a, z in table:
        print(f"  p.{a}-{z}  {t}  ({q})")


def corps_cartes(cartes):
    """Planche de 12 cartes : page 1 = recto, page 2 = verso (miroir pour l'impression recto-verso)."""
    st = ("<style>.grille{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:60mm;gap:0}"
          ".carte{border:1px dashed #9aa6bb;display:flex;align-items:center;justify-content:center;text-align:center;"
          "padding:4mm;font-size:16pt}.verso{color:#0b7a3b;font-weight:700}</style>")
    pad = cartes + [{"recto": "", "verso": ""}] * (12 - len(cartes))
    recto = "".join(f'<div class="carte">{html.escape(c["recto"])}</div>' for c in pad)
    verso = ""
    for r in range(4):  # miroir horizontal par ligne
        for c in reversed(pad[r * 3:(r + 1) * 3]):
            verso += f'<div class="carte verso">{html.escape(c["verso"])}</div>'
    return (st + '<section class="page"><h2 style="margin:0 0 3mm">Cartes Leitner — recto (imprimer recto-verso, puis découper)</h2>'
            f'<div class="grille">{recto}</div></section>'
            f'<section class="page"><h2 style="margin:0 0 3mm">Cartes Leitner — verso</h2><div class="grille">{verso}</div></section>')


def css_polices():
    """@font-face en base64 (Instrument Serif, Space Grotesk) : pages HTML autonomes, hors ligne."""
    import base64
    def police(nom, famille, style, poids):
        b = base64.b64encode(open(os.path.join(ICI, "modeles", "fonts", nom), "rb").read()).decode()
        return (f'@font-face {{ font-family:"{famille}"; font-style:{style}; font-weight:{poids}; font-display:swap; '
                f'src:url(data:font/woff2;base64,{b}) format("woff2"); }}\n')
    return (police("instrument-serif-latin-400-normal.woff2", "Instrument Serif", "normal", "400")
            + police("instrument-serif-latin-400-italic.woff2", "Instrument Serif", "italic", "400")
            + police("space-grotesk-latin-wght-normal.woff2", "Space Grotesk", "normal", "300 700"))


def saisie_html(doc, comps):
    modele = open(os.path.join(ICI, "modeles", "saisie.html"), encoding="utf-8").read()
    act = sorted(actives(comps))
    donnees = {
        "doc": doc,
        "competences": {k: {"libelle": comps[k]["libelle"], "famille": comps[k]["famille"], "formats": comps[k]["formats"]} for k in act},
        "historique": lire(os.path.join(RACINE, "etat", "historique.json"), []),
        "poids_format": POIDS_FORMAT,
        "jours_bilan": [j["jour"] for j in doc["jours"]] if doc["type"] == "diagnostic" else [14],
    }
    return modele.replace("/*__FONTS__*/", css_polices()).replace("/*__DONNEES__*/null", json.dumps(donnees, ensure_ascii=False))


# ----------------------------------------------------------------------------- ANALYSE
PAIRES_HOM = [{"a", "à"}, {"et", "est"}, {"son", "sont"}, {"on", "ont"}, {"ou", "où"}, {"ces", "ses"}, {"ce", "se"}]


def phon(m):
    """Clé phonétique très simplifiée (pour E-PHON)."""
    m = norm(m)
    for a, b in [("eau", "o"), ("au", "o"), ("ai", "è"), ("ei", "è"), ("é", "e"), ("è", "e"), ("ê", "e"), ("ez", "e"),
                 ("er", "e"), ("ç", "s"), ("ss", "s"), ("c", "k"), ("qu", "k"), ("gu", "g"), ("ge", "j"), ("ph", "f"),
                 ("en", "an"), ("em", "an"), ("am", "an"), ("om", "on"), ("im", "in"), ("ain", "in"), ("ein", "in"),
                 ("h", ""), ("ent", ""), ("s", ""), ("x", ""), ("t", ""), ("d", ""), ("p", ""), ("mm", "m"), ("nn", "n"),
                 ("ll", "l"), ("tt", "t"), ("rr", "r"), ("e", "")]:
        m = m.replace(a, b)
    return m


def classe_erreur(it, ecrit, comp):
    c, e = norm(it["cible"]), norm(ecrit or "")
    if not e:
        return None
    if {c, e} in PAIRES_HOM:
        return "E-HOM"
    verbe = comp.startswith(("V-", "G-SV")) or comp == "H-ER"
    if verbe:
        if comp.startswith("G-SV") or (c.endswith("nt") and e in (c[:-2], c[:-1])):
            return "E-SV"
        if comp == "V-PC" and e.split(" ")[0] != c.split(" ")[0]:
            return "E-AUX"
        if c[:3] == e[:3] or c.split(" ")[0] == e.split(" ")[0]:
            return "E-TERM"
        return "E-RAD"
    if comp == "L-MUET" and c.startswith(e):
        return "E-MUET"
    if comp in ("L-CC", "L-GGE", "L-GGU", "L-SSS", "L-MBP"):
        return "E-POS" if phon(c) == phon(e) or len(c) == len(e) or abs(len(c) - len(e)) == 1 else "E-PHON"
    if comp == "L-USU":
        return "E-USU"
    if c.rstrip("sx") == e.rstrip("sx") and c != e:
        return "E-NB"
    if c.rstrip("e") == e.rstrip("e"):
        return "E-GR"
    if phon(c) != phon(e):
        return "E-PHON"
    return "E-AUTRE"


def analyser(qdir):
    comps, refdoc = ref()
    doc = lire(os.path.join(qdir, "items.json"))
    res = lire(os.path.join(qdir, "resultats.json"))
    if not res:
        raise SystemExit(f"resultats.json absent dans {qdir}")
    if res.get("quinzaine") != doc["quinzaine"]:
        raise SystemExit("resultats.json ne correspond pas à cette quinzaine")
    etats = {r["id"]: r for r in res["items"]}
    manquants = [it["id"] for _, _, it in tous_items(doc) if it["id"] not in etats]
    diag = doc["type"] in ("diagnostic", "global")
    jours_bilan = {j["jour"] for j in doc["jours"]} if diag else {14}
    if any(i.split("-")[1] in {f"J{n}" for n in jours_bilan} for i in manquants):
        raise SystemExit("Bilan incomplet, items manquants : " + ", ".join(manquants[:20]))

    # scores
    agr, erreurs, phono = {}, {}, [0, 0]
    for j, b, it in tous_items(doc):
        r = etats.get(it["id"])
        if not r or r["etat"] == "non_fait":
            continue
        ok = 1 if r["etat"] == "juste" else 0
        if it["competence"] == "PHONO":
            phono[0] += ok; phono[1] += 1
            if not ok:
                erreurs.setdefault("PHONO", []).append("E-PHON")
            continue
        w = 1.0 if j["jour"] in jours_bilan else 0.5
        k = (it["competence"], it["format"])
        a = agr.setdefault(k, [0.0, 0.0]); a[0] += w * ok; a[1] += w
        if not ok and it["format"] == "P":
            erreurs.setdefault(it["competence"], []).append(classe_erreur(it, r.get("ecrit"), it["competence"]) or "E-NC")

    etat_p = os.path.join(RACINE, "etat", "etat.json")
    etat = lire(etat_p) or {"version_referentiel": refdoc["version"], "competences": {}, "alertes": []}
    act = actives(comps)
    qn = num_q(doc["quinzaine"])
    for k in sorted(act):
        c = etat["competences"].setdefault(k, {"M": {}, "N": {}, "age": {}, "quinzaines_rouge": 0, "verts_consecutifs": 0,
                                               "acquis_le": None, "prochaine_revue": None})
        bilan_vu = False
        for f in comps[k]["formats"]:
            if (k, f) in agr:
                s, n = agr[(k, f)][0] / agr[(k, f)][1], agr[(k, f)][1]
                alpha = 1.0 if (diag or c["M"].get(f) is None) else 0.6 * min(1, n / 4)
                c["M"][f] = round(alpha * s + (1 - alpha) * (c["M"].get(f) or 0), 3)
                c["N"][f] = c["N"].get(f, 0) + n
                c["age"][f] = 0
                bilan_vu = True
            else:
                c["age"][f] = c["age"].get(f, 0) + 1
        fs = [f for f in comps[k]["formats"] if c["M"].get(f) is not None]
        if not fs:
            c.update(global_=None, statut="a_mesurer", profil=None)
            c["global"] = None
            continue
        tot = sum(POIDS_FORMAT[f] for f in fs)
        g = round(sum(POIDS_FORMAT[f] * c["M"][f] for f in fs) / tot, 3)
        c["global"] = g
        stat = "rouge" if g < 0.6 else "orange" if g < 0.85 else "vert"
        if bilan_vu:
            c["verts_consecutifs"] = c["verts_consecutifs"] + 1 if stat == "vert" else 0
        c["quinzaines_rouge"] = c["quinzaines_rouge"] + 1 if stat == "rouge" else 0
        Mp = c["M"].get("P", g)
        if stat == "vert" and c["verts_consecutifs"] >= 2 and Mp >= 0.85:
            if not c["acquis_le"]:
                c["acquis_le"] = doc["quinzaine"]; c["prochaine_revue"] = qn + 1; c["pas_revue"] = 1
            stat = "acquis"
            if c.get("prochaine_revue") is not None and c["prochaine_revue"] <= qn and bilan_vu:
                c["pas_revue"] = min(8, c.get("pas_revue", 1) * 2); c["prochaine_revue"] = qn + c["pas_revue"]
        elif c["acquis_le"] and stat != "vert":
            c["acquis_le"] = None; c["prochaine_revue"] = None  # rechute
        if any(c["N"].get(f, 0) < 2 for f in comps[k]["formats"]) or any(c["age"].get(f, 0) >= 3 for f in comps[k]["formats"]):
            if stat in ("vert", "acquis"):
                stat = "a_mesurer"
        c["statut"] = stat
        R, C, P = (c["M"].get(f) for f in FORMATS)
        prof = None
        if stat in ("rouge", "orange"):
            if R is not None and C is not None and R < .6 and C < .6:
                prof = "REGLE"
            elif k.startswith(("V-", "G-PLX", "G-FEMX")) and R is not None and C is not None and R >= .6 and C < .6:
                prof = "FORMES"
            elif R is not None and P is not None and R >= .8 and P < .6:
                prof = "AUTO"
            else:
                prof = "FRAGILE"
        else:
            prof = "MAINTIEN"
        c["profil"] = prof
        c["erreurs"] = {e: erreurs.get(k, []).count(e) for e in sorted(set(erreurs.get(k, [])))}

    # alertes
    alertes = []
    if phono[1]:
        etat["phono"] = {"score": phono[0], "sur": phono[1]}
        if phono[0] < 6:
            alertes.append(f"Mots à écrire (sons) : {phono[0]}/{phono[1]}. La transcription des sons est fragile : un avis d'orthophoniste peut être utile.")
    toutes = [e for k, l in erreurs.items() if k != "PHON0" for e in l]
    nphon = toutes.count("E-PHON")
    hist_phon = etat.setdefault("ephon_hist", [])
    hist_phon.append(round(nphon / len(toutes), 3) if toutes else 0)
    if len(hist_phon) >= 2 and min(hist_phon[-2:]) >= 0.15:
        alertes.append("Les erreurs de son représentent au moins 15 % des erreurs de dictée sur 2 quinzaines : un avis d'orthophoniste est conseillé.")
    etat["alertes"] = alertes
    jours = res.get("jours", [])
    etat["regularite"] = {"seances_faites": sum(1 for x in jours if x.get("faite")), "sur": len(doc["jours"])}
    etat["derniere_quinzaine"] = doc["quinzaine"]
    etat["version_referentiel"] = refdoc["version"]
    etat["maj_le"] = dt.date.today().isoformat()
    ecrire(etat_p, etat)

    # historique + leitner
    hp = os.path.join(RACINE, "etat", "historique.json")
    hist = [h for h in (lire(hp, []) or []) if h["quinzaine"] != doc["quinzaine"]]
    hist.append({"quinzaine": doc["quinzaine"], "date": dt.date.today().isoformat(),
                 "competences": {k: {"global": v.get("global"), "statut": v.get("statut"), "M": v.get("M")} for k, v in etat["competences"].items()},
                 "regularite": etat["regularite"], "humeurs": [x.get("humeur") for x in jours]})
    ecrire(hp, hist)
    lp = os.path.join(RACINE, "etat", "leitner.json")
    lt = lire(lp, {"entrees": []})
    deja = {e["mot"] for e in lt["entrees"]}
    nouveaux = []
    for x in jours:
        for m in x.get("mots_rates", []):
            if m and m not in deja:
                nouveaux.append(m); deja.add(m)
    for _, b, it in tous_items(doc):
        r = etats.get(it["id"])
        if r and r["etat"] == "faux" and it["type"] in ("P-DICT", "C-TAB") and it["competence"] != "PHONO" and it["reponses"][0] not in deja:
            nouveaux.append(it["reponses"][0]); deja.add(it["reponses"][0])
    lt["entrees"] += [{"mot": m, "quinzaine": doc["quinzaine"]} for m in nouveaux]
    ecrire(lp, lt)

    # rapport
    plan = planifier_calc(etat, comps, num_q(doc["quinzaine"]) + 1)
    html_vers_pdf(rapport_html(doc, etat, comps, erreurs, plan), os.path.join(qdir, "rapport.pdf"))
    with open(os.path.join(qdir, "qc.md"), "a", encoding="utf-8") as f:
        f.write(f"## Analyse — {dt.datetime.now():%Y-%m-%d %H:%M}\nItems saisis : {len(etats)} ; manquants (séances) : {len(manquants)} ; "
                f"alertes : {len(alertes)} ; nouveaux mots Leitner : {len(nouveaux)}\n\n")
    suivi_html()
    print(f"Analyse OK — {len(etats)} résultats ; alertes : {alertes or 'aucune'}")
    print("Focus proposés pour la suite :", plan["focus"], "| secondaires :", plan["secondaires"])
    return etat


COUL = {"rouge": "#e5484d", "orange": "#f5a524", "vert": "#30a46c", "acquis": "#1f7a4d", "a_mesurer": "#b8c0cc"}
LIB_STAT = {"rouge": "à travailler", "orange": "fragile", "vert": "maîtrisé", "acquis": "acquis ⭐", "a_mesurer": "à mesurer"}
LIB_PROF = {"REGLE": "règle à apprendre", "FORMES": "formes à mémoriser", "AUTO": "connue, pas automatique",
            "FRAGILE": "fragile", "MAINTIEN": "—", None: "—"}
LIB_ERR = {"E-HOM": "homophone confondu", "E-NB": "pluriel oublié", "E-GR": "féminin oublié", "E-SV": "accord du verbe",
           "E-TERM": "terminaison du verbe", "E-RAD": "radical du verbe", "E-AUX": "auxiliaire", "E-POS": "règle de position",
           "E-MUET": "lettre muette", "E-USU": "mot à apprendre", "E-PHON": "son mal transcrit", "E-AUTRE": "autre", "E-NC": "non précisé"}


def ceinture(part):
    for seuil, nom in [(1, "noire"), (.8, "bleue"), (.6, "verte"), (.4, "orange"), (.2, "jaune")]:
        if part >= seuil - 1e-9:
            return nom
    return "blanche"


def pct(x):
    return "–" if x is None else f"{round(100 * x)} %"


def rapport_html(doc, etat, comps, erreurs, plan):
    _, refdoc = ref()
    fam = refdoc["familles"]
    lignes = []
    for f in "LHGV":
        ks = [k for k in sorted(etat["competences"]) if comps[k]["famille"] == f]
        if not ks:
            continue
        lignes.append(f'<tr><th colspan="7">{fam[f]}</th></tr>')
        for k in ks:
            c = etat["competences"][k]
            st = c.get("statut", "a_mesurer")
            err = ", ".join(f"{LIB_ERR.get(e,e)} ×{n}" for e, n in sorted(c.get("erreurs", {}).items(), key=lambda x: -x[1])[:1])
            lignes.append(f'<tr><td><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:{COUL[st]}"></span> '
                          f'{html.escape(comps[k]["libelle"])}</td><td>{pct(c["M"].get("R"))}</td><td>{pct(c["M"].get("C"))}</td>'
                          f'<td>{pct(c["M"].get("P"))}</td><td><b>{pct(c.get("global"))}</b></td><td>{LIB_STAT[st]}</td>'
                          f'<td>{LIB_PROF[c.get("profil")]}{" · <span style=color:#8a93a6>" + err + "</span>" if err else ""}</td></tr>')
    al = "".join(f"<li>{html.escape(a)}</li>" for a in etat.get("alertes", [])) or "<li>Aucune</li>"
    ceint = []
    for f in "LHGV":
        ks = [k for k in etat["competences"] if comps[k]["famille"] == f]
        if ks:
            part = sum(1 for k in ks if etat["competences"][k].get("statut") in ("vert", "acquis")) / len(ks)
            ceint.append(f"{fam[f]} : <b>{ceinture(part)}</b>")
    lib = lambda ks: ", ".join(comps[k]["libelle"] for k in ks) or "—"
    reg = etat.get("regularite", {})
    corps = f"""
<style>@page {{ margin: 9mm 11mm; }} header.jour {{ margin-bottom: 2mm; padding-bottom: 2mm; }} header.jour h1 {{ font-size: 16pt; }} .encadre {{ margin: 2mm 0; padding: 2mm 4mm; }}</style>
<section class="page" style="font-size:9pt">
<header class="jour"><div><h1>Rapport — {html.escape(doc.get('titre', doc['quinzaine']))}</h1>
<div class="sous">{doc['quinzaine']} · séances faites : {reg.get('seances_faites','?')}/{reg.get('sur','?')} · {dt.date.today():%d/%m/%Y}</div></div></header>
<table class="rap"><tr><th style="width:30%">Compétence</th><th style="width:8%">Reconn.</th><th style="width:8%">Compl.</th><th style="width:8%">Produire</th><th style="width:7%">Global</th><th style="width:10%">Statut</th><th>Profil · erreur principale</th></tr>
{''.join(lignes)}</table>
<div class="encadre" style="margin-top:4mm"><b>Prochaine quinzaine ({plan['quinzaine']})</b><br>
Priorités : <b>{html.escape(lib(plan['focus']))}</b><br>Consolidation : {html.escape(lib(plan['secondaires']))}<br>
Révisions : {html.escape(lib(plan['maintien']))}</div>
<div class="encadre"><b>Ceintures</b> — {' · '.join(ceint)}</div>
<div class="encadre"><b>Alertes</b><ul style="margin:0">{al}</ul></div>
<div class="just">Lecture : Reconnaître = choisir la bonne forme ; Compléter = écrire la forme quand on sait ce qui est demandé ;
Produire = bien écrire sans indice (dictée). Statut : rouge &lt; 60 %, orange 60–85 %, vert ≥ 85 %.</div>
</section>"""
    return page_html("Rapport " + doc["quinzaine"], corps)


# ----------------------------------------------------------------------------- PLANIFICATION
def num_q(q):
    return int(re.match(r"Q(\d+)", q).group(1))


FACT_NIV = {"S": 1.2, "A": 1.0, "X": 0.4}
MIX = {"REGLE": {"R": .4, "C": .4, "P": .2}, "FORMES": {"R": .1, "C": .6, "P": .3}, "AUTO": {"R": 0, "C": .3, "P": .7},
       "FRAGILE": {"R": .2, "C": .4, "P": .4}, "MAINTIEN": {"R": 0, "C": 0, "P": 1}, None: {"R": .3, "C": .4, "P": .3}}
TYPE_FMT = {"R": "R-QCM", "C": "C-TROU", "P": "P-REEC"}
NB_BLOC = {"R-QCM": 8, "C-TROU": 8, "C-TAB": 10, "P-REEC": 3, "R-ID": 6}


def planifier_calc(etat, comps, qn, forcer=(), exclure=(), debut=None):
    act = actives(comps) - set(exclure)
    C = etat["competences"]
    g = lambda k: (C.get(k, {}).get("global") if C.get(k, {}).get("global") is not None else 0.0)
    st = lambda k: C.get(k, {}).get("statut", "a_mesurer")

    def prio(k):
        return (1 - g(k)) * comps[k]["frequence"] * FACT_NIV[comps[k]["niveau"]] * (1 + 0.2 * C.get(k, {}).get("quinzaines_rouge", 0))

    def remonte(k, vus=()):
        """Si un prérequis actif est rouge, c'est lui qui devient candidat."""
        for p in comps[k]["prerequis"]:
            if p in act and p not in vus and st(p) == "rouge":
                return remonte(p, vus + (k,))
        return k
    rouges = sorted({remonte(k) for k in act if st(k) == "rouge"}, key=lambda k: (-prio(k), k))
    oranges = sorted([k for k in act if st(k) == "orange"], key=lambda k: (-prio(k), k))
    focus, unites, parfam = [], 0, {}
    for k in list(forcer) + rouges + ([] if rouges else oranges):
        if k in focus or k not in comps:
            continue
        u = 2 if C.get(k, {}).get("profil") == "REGLE" else 1
        if k not in forcer and (unites + u > 3 or parfam.get(comps[k]["famille"], 0) >= 2):
            continue
        focus.append(k); unites += u; parfam[comps[k]["famille"]] = parfam.get(comps[k]["famille"], 0) + 1
        if unites >= 3 and k not in forcer:
            break
    secondaires = [k for k in oranges if k not in focus][:4]
    maintien = sorted(k for k in act if k not in focus and k not in secondaires and
                      (st(k) == "a_mesurer" or (st(k) in ("vert", "acquis") and (C.get(k, {}).get("prochaine_revue") or qn) <= qn)))
    return {"quinzaine": f"Q{qn:02d}", "focus": focus, "secondaires": secondaires, "maintien": maintien}


def fmt_ordre(k, comps, profil, n):
    """Suite déterministe de n formats selon le mélange du profil (arrondi « plus grand reste »)."""
    mix = {f: v for f, v in MIX[profil].items() if f in comps[k]["formats"] and v > 0} or {comps[k]["formats"][0]: 1}
    tot = sum(mix.values())
    out, acc = [], {f: 0.0 for f in mix}
    for _ in range(n):
        for f in mix:
            acc[f] += mix[f] / tot
        f = max(acc, key=lambda x: (acc[x], -"RCP".index(x)))
        acc[f] -= 1; out.append(f)
    return out


def type_pour(k, f):
    if f == "C" and k.startswith("V-") and k not in ("V-ID", "V-TPS"):
        return "C-TAB"
    if f == "R" and k == "V-ID":
        return "R-ID"
    return TYPE_FMT[f]


def planifier(forcer=(), exclure=(), debut=None):
    comps, _ = ref()
    etat = lire(os.path.join(RACINE, "etat", "etat.json"))
    if not etat:
        raise SystemExit("etat.json absent : analyser d'abord le diagnostic")
    qn = num_q(etat["derniere_quinzaine"]) + 1
    p = planifier_calc(etat, comps, qn, forcer, exclure)
    F, S, M = p["focus"], p["secondaires"], p["maintien"]
    prof = lambda k: etat["competences"].get(k, {}).get("profil")
    A, B, Cc = (F + [None, None, None])[:3]
    theme0 = qn % len(THEMES)
    # ordre de passage des formats par compétence (sur toute la quinzaine)
    files = {k: fmt_ordre(k, comps, prof(k), 30) for k in F + S + M}

    def bloc(k, n_override=None):
        f = files[k].pop(0)
        t = type_pour(k, f)
        return {"competences": [k], "format": f, "type": t, "nb_items": n_override or NB_BLOC[t]}

    def seance(ks, fiche=None, n_blocs=3):
        blocs, i = [], 0
        while len(blocs) < n_blocs and ks:
            blocs.append(bloc(ks[i % len(ks)])); i += 1
        return blocs
    sec = (S + F)[:4] or F
    jours = []
    gabarit = {
        1: ("seance", [A], A), 2: ("seance", [A] + sec[:1], None), 3: ("seance", [B or A], B),
        4: ("seance", [x for x in (A, B) if x], None), 5: ("seance", [Cc] if Cc else [x for x in (A, B) if x], Cc),
        6: ("seance", [x for x in (A, B, Cc) if x] + sec[:1], None), 7: ("ludique", [], None),
        8: ("controle", [x for x in (A, B, Cc) if x], None), 9: ("seance", [x for x in (A, B) if x] + sec[1:2], None),
        10: ("seance", [x for x in (B, Cc) if x] + sec[2:3], None), 11: ("seance", [x for x in (A, Cc) if x] + sec[3:4], None),
        12: ("seance", [x for x in (A, B, Cc) if x], None), 13: ("revision", F + S, None), 14: ("bilan", F + S + M, None)}
    d0 = dt.date.fromisoformat(debut) if debut else dt.date.today() + dt.timedelta(days=1)
    for n in range(1, 15):
        typ, ks, fiche = gabarit[n]
        ks = [k for k in ks if k]
        theme = THEMES[(theme0 + n) % len(THEMES)]
        j = {"jour": n, "date": (d0 + dt.timedelta(days=n - 1)).isoformat(), "type": typ, "theme": theme,
             "fiches": [fiche] if fiche else [], "blocs": [], "dictee": None}
        if typ == "seance":
            j["blocs"] = seance(ks, fiche, 3 if len(ks) > 1 else 2)
            maint = M[(n - 1) % len(M)] if M and n >= 9 else None
            j["dictee"] = {"competences": ks + ([maint] if maint else []), "nb_cibles": 8, "mots": [25, 40], "leitner": True}
        elif typ == "ludique":
            j["blocs"] = [{"competences": F, "format": "P", "type": "P-DICT", "nb_items": 8, "note": "défi dictée chronométrée"},
                          {"competences": F + S, "format": "R", "type": "R-QCM", "nb_items": 10, "note": "quiz oral, le parent lit"}]
        elif typ == "controle":
            j["blocs"] = [{"competences": ks, "format": "P", "type": "P-REEC", "nb_items": 6}]
            j["dictee"] = {"competences": ks, "nb_cibles": 6, "mots": [25, 35]}
        elif typ == "revision":
            j["fiches"] = F
            j["blocs"] = [{"competences": F, "format": "C", "type": "C-TROU", "nb_items": 8},
                          {"competences": S or F, "format": "R", "type": "R-QCM", "nb_items": 8}]
            j["dictee"] = {"competences": F + S, "nb_cibles": 8, "mots": [30, 40]}
        elif typ == "bilan":
            j["blocs"] = ([{"competences": [k], "format": f, "type": type_pour(k, f), "nb_items": 3}
                           for k in F for f in comps[k]["formats"] if f != "P"]
                          + [{"competences": [k], "format": "C", "type": type_pour(k, "C"), "nb_items": 2} for k in S if "C" in comps[k]["formats"]])
            j["dictee"] = {"competences": F + S + M, "nb_cibles": 3 * len(F) + 2 * len(S) + len(M), "mots": [50, 70],
                           "note": "porte les items P du bilan : 3 par focus, 2 par secondaire, 1 par maintien"}
        jours.append(j)
    plan = {"quinzaine": p["quinzaine"], "date_debut": d0.isoformat(), "genere_le": dt.datetime.now().isoformat(timespec="seconds"),
            "focus": F, "secondaires": S, "maintien": M, "profils": {k: prof(k) for k in F + S},
            "forcer": list(forcer), "exclure": list(exclure), "graine": qn, "jours": jours}
    # les dictées sont aussi des blocs P-DICT pour le contrôle A-2
    for j in jours:
        if j["dictee"]:
            ks = j["dictee"]["competences"]
            j["blocs"].append({"competences": ks, "format": "P", "type": "P-DICT", "nb_items": j["dictee"]["nb_cibles"]})
    qdir = os.path.join(RACINE, "quinzaines", p["quinzaine"])
    ecrire(os.path.join(qdir, "plan.json"), plan)
    print(f"Plan {p['quinzaine']} écrit : focus {F}, secondaires {S}, maintien {M}")
    return plan


# ----------------------------------------------------------------------------- SUIVI
def suivi_html():
    """suivi.html : vue cumulée (domaines, compétences, tendances, régularité), autonome et hors ligne."""
    comps, _ = ref()
    etat = lire(os.path.join(RACINE, "etat", "etat.json"), {}) or {}
    hist = lire(os.path.join(RACINE, "etat", "historique.json"), []) or []
    lt = lire(os.path.join(RACINE, "etat", "leitner.json"), {"entrees": []}) or {"entrees": []}
    donnees = {
        "maj": etat.get("maj_le"),
        "competences": {k: {"libelle": c["libelle"], "famille": c["famille"]} for k, c in comps.items() if c.get("periode") == "T1" or any(k in h["competences"] for h in hist)},
        "historique": hist,
        "etat": {k: {x: v.get(x) for x in ("profil", "quinzaines_rouge", "erreurs")} for k, v in (etat.get("competences") or {}).items()},
        "alertes": etat.get("alertes", []),
        "leitner": len(lt.get("entrees", [])),
    }
    modele = open(os.path.join(ICI, "modeles", "suivi.html"), encoding="utf-8").read()
    css = css_polices()
    out = os.path.join(RACINE, "suivi.html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(modele.replace("/*__FONTS__*/", css).replace("/*__DONNEES__*/null", json.dumps(donnees, ensure_ascii=False)))
    print(f"suivi.html écrit ({len(hist)} quinzaine(s))")
    return out


# ----------------------------------------------------------------------------- CLI
if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    for c in ("valider", "rendre", "analyser"):
        s = sp.add_parser(c); s.add_argument("dossier")
    sp.add_parser("suivi")
    s = sp.add_parser("planifier")
    s.add_argument("--debut"); s.add_argument("--forcer", default=""); s.add_argument("--exclure", default="")
    a = ap.parse_args()
    if a.cmd == "valider":
        sys.exit(0 if valider(a.dossier) else 1)
    if a.cmd == "rendre":
        rendre(a.dossier)
    if a.cmd == "analyser":
        analyser(a.dossier)
    if a.cmd == "suivi":
        suivi_html()
    if a.cmd == "planifier":
        planifier([x for x in a.forcer.split(",") if x], [x for x in a.exclure.split(",") if x], a.debut)
