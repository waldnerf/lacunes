"""Q00 — diagnostic v3 : même matériel que la v2, redistribué.
Règles : chaque jour = de la conjugaison (choisir + écrire la forme), un mélange « choisir / compléter / écrire en entier »,
et l'écriture longue (dictée, transformation) en dernier. Les nouveaux items de conjugaison sont calculés par le conjugueur de référence."""
import copy, json, os, sys
import json as _j
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts"))
import q00_formeA as v2
import conjugueur as cj

SORTIE = v2.SORTIE
V2 = {(j["jour"], b["id"]): b for j in v2.DOC["jours"] for b in j["blocs"]}
def items(jour, bloc, filtre=None):
    return [copy.deepcopy(i) for i in V2[(jour, bloc)]["items"] if (filtre is None or filtre(i))]
def strip(its):
    for i in its: i.pop("id", None)
    return its

def deal(its, jours):
    """Répartit en alternant les compétences : chaque jour reçoit un mélange."""
    pos, vus = [], {}
    for i in its:
        k = i["competence"]; vus[k] = vus.get(k, 0) + 1; pos.append((vus[k], k, i))
    pos.sort(key=lambda t: (t[0], t[1]))
    out = {j: [] for j in jours}
    for n, (_, _, i) in enumerate(pos):
        out[jours[n % len(jours)]].append(i)
    return out

# ------------------------------------------------------------------ banques d'items
LOCKED = {"V-IMP", "V-PC", "V-FPR", "V-TPS"}   # perimetre.json : seul le présent est au programme
def ok(i): return i["competence"] not in LOCKED
LH_R = strip(items(1, "B3", ok) + items(2, "B2", ok))                                      # 48 choisir (L/H)
LH_C = strip(items(2, "B1", ok) + items(3, "B2", ok) + items(4, "B1", ok))                      # 48 compléter (L/H)
G_R = strip(items(4, "B4", lambda i: i["competence"] in ("G-NB", "G-GR", "G-SV", "G-SV2", "L-USU")))  # 15
V_R = strip(items(4, "B4", lambda i: i["competence"] in ("V-PR1", "V-PRA") and "mangeons" not in _j.dumps(i, ensure_ascii=False)))
TPS = []
ID_R = strip(items(4, "B2"))                                                         # 4
GV_C = strip(items(5, "B2", ok) + items(7, "B2", ok))                                        # 27 compléter (G/V)
RETENIR = strip(items(5, "B4"))

# nouveaux items « écris la forme » (conjugaison), contrôlés par le conjugueur
EXIST = {(i["verbe"], i["temps"], i["personne"]) for i in items(6, "B2")}
def Q(c, enonce, options, rep, theme="mix"):
    return v2.qcm(c, enonce, options, rep, theme)
V_NEW = strip([
  Q("V-PR1","Nous {} des pâtes à Rome.",["mangeons","mangons","mangeont"],"mangeons"),
  Q("V-PR1","Nous {} le match à neuf heures.",["commençons","commencons","commenceons"],"commençons"),
  Q("V-PR1","Nous {} la balle au gardien.",["lançons","lancons","lanceons"],"lançons"),
  Q("V-PR1","Les enfants {} les chaises.",["placent","plaçent","places"],"placent"),
  Q("V-PR1","Nous {} dans la mer.",["nageons","nagons","nageont"],"nageons"),
  Q("V-PR1","Nous {} le chien.",["appelons","appellons","appelez"],"appelons"),
  Q("V-PR1","Elle {} son ami.",["appelle","appèle","apelle"],"appelle"),
  Q("V-PR1","Tu {} le ballon loin.",["jettes","jetes","jète"],"jettes"),
  Q("V-PR1","J’{} du pain.",["achète","achéte","achete"],"achète"),
  Q("V-PR1","Nous {} des billets.",["achetons","achètons","achettons"],"achetons"),
  Q("V-PR1","Il {} la main.",["lève","leve","léve"],"lève"),
  Q("V-PR1","Je {} le sport.",["préfère","préfére","prefère"],"préfère"),
  Q("V-PR1","Nous {} le sport.",["préférons","préfèrons","préférent"],"préférons"),
  Q("V-PR1","Tu {} la règle.",["répètes","répétes","répète"],"répètes"),
  Q("V-PR1","Les joueurs {} le terrain.",["nettoient","nettoyent","nettoie"],"nettoient"),
  Q("V-PR1","J’{} un message.",["envoie","envoye","envois"],"envoie"),
  Q("V-PR1","Tu {} un mot juste.",["emploies","employes","emploient"],"emploies"),
  Q("V-PR1","Nous {} le camp.",["protégeons","protégons","protègons"],"protégeons"),
  Q("V-PR1","Il {} le camp.",["protège","protége","protèje"],"protège"),
  Q("V-PRA","Vous {} au stade.",["êtes","êtez","étes"],"êtes"),
  Q("V-PRA","Ils {} un ballon.",["ont","on","ons"],"ont"),
  Q("V-PRA","Nous {} à la piscine.",["allons","allont","alons"],"allons"),
  Q("V-PRA","Ils {} à la piscine.",["vont","vons","vonts"],"vont"),
  Q("V-PRA","Tu {} faim.",["as","a","à"],"as"),
  Q("V-PRA","Ils {} contents.",["sont","son","sons"],"sont"),
  Q("V-PRA","Tu {} au marché.",["vas","va","vat"],"vas"),
  Q("V-PR1","Elles {} au ballon.",["jouent","joue","jouens"],"jouent"),
  Q("V-PR1","Nous {} le match.",["gagnons","gagnont","gagnos"],"gagnons"),
])
V_R = V_R + V_NEW

NOUVEAUX = [  # (compétence, verbe, personne) : présent seulement, tous les radicaux
  *[("V-PRA", v, p) for v, p in [("être","nous"),("avoir","ils"),("aller","vous"),("être","tu"),("avoir","nous"),("aller","ils"),("être","ils"),("avoir","vous"),("aller","nous"),("être","vous")]],
  *[("V-PR1", v, p) for v, p in [("jouer","je"),("gagner","ils"),("grimper","tu"),("regarder","vous"),("marquer","il"),("siffler","elles"),("chanter","nous"),("danser","ils"),("trouver","vous"),("parler","je"),("écouter","elles")]],
  # -cer / -ger : le c et le g changent devant -ons
  *[("V-PR1", v, p) for v, p in [("commencer","nous"),("lancer","nous"),("placer","nous"),("avancer","nous"),("lancer","ils"),("manger","nous"),("nager","nous"),("ranger","nous"),("partager","nous"),("voyager","nous"),("bouger","ils"),("manger","ils")]],
  # radicaux instables (appeler, jeter, acheter, lever, préférer, répéter, -oyer)
  *[("V-PR1", v, p) for v, p in [("appeler","nous"),("appeler","ils"),("jeter","tu"),("jeter","ils"),("acheter","nous"),("acheter","ils"),("lever","elle"),("lever","ils"),("préférer","je"),("préférer","nous"),("répéter","tu"),("répéter","vous"),("nettoyer","ils"),("nettoyer","nous"),("envoyer","je"),("envoyer","ils"),("employer","tu"),("protéger","nous")]],
]
CTAB = []
for c, v, p in NOUVEAUX:
    CTAB.append(v2.tab(c, v, "present", p, cj.forme(v, "present", p)))
strip(CTAB)

JOURS = [1, 2, 3, 4, 5, 6, 7]
d_ctab = deal(CTAB, JOURS)
d_vr = deal(V_R, JOURS)
d_lhr = deal(LH_R, JOURS)
d_lhc = deal(LH_C, JOURS)
d_gr = deal(G_R, [3, 4, 5, 6, 7])
d_gvc = deal(GV_C, [3, 4, 5, 6, 7])
# équilibrage des durées : le jour 5 (transformations seulement) reçoit quelques compléments de plus
d_lhc[5] += [d_lhc[7].pop() for _ in range(3)] + [d_lhc[4].pop() for _ in range(2)]
d_lhc[6] += [d_lhc[1].pop() for _ in range(2)] + [d_lhc[2].pop()]
d_tps = {}
D = {  # dictées et écritures longues (blocs complets de la v2)
  1: [V2[(1, "B1")], V2[(1, "B2")]], 2: [V2[(3, "B1")]], 3: [V2[(5, "B1")]], 4: [V2[(6, "B1")]],
  5: [V2[(5, "B3")]], 6: [V2[(6, "B3")]], 7: [V2[(7, "B1")]],
}
STD = ["Même déroulement chaque jour : pas d'aide, pas de correction pendant la séance.", "Si l'enfant bloque, il passe à la suite."]
J1P = v2.J1["consignes_parent"]
TITRES = {
  1: ("Chevaliers : mots, homophones et dictée", ["chevaliers", "animaux"]),
  2: ("Animaux : lettres, petits mots et dictée du dauphin", ["animaux", "sport"]),
  3: ("Accords, petits mots et dictée", ["sport", "Romains"]),
  4: ("Verbes, accords et dictée", ["Romains", "sport"]),
  5: ("Transformer les phrases", ["pays", "Romains"]),
  6: ("Le présent : tous les verbes", ["pays", "animaux"]),
  7: ("Grande dictée et révision", ["sport", "Romains"]),
}

def bloc(typ, titre, consigne, its, **kw):
    return dict(type=typ, titre=titre, consigne=consigne, items=its, **kw)

jours = []
for n in JOURS:
    bl = []
    bl.append(bloc("R-QCM", "Conjugaison : choisis la bonne forme", "Écris la lettre de la forme correcte.", d_vr[n]))
    if n in d_tps:
        bl.append(bloc("R-QCM", "Quel temps ?", "Écris la lettre du temps du verbe en gras.", d_tps[n]))
    if n == 5:
        bl.append(bloc("R-ID", "Trouve le verbe", "Recopie le verbe conjugué.", ID_R))
    bl.append(bloc("C-TAB", "Conjugaison : écris la forme", "Conjugue le verbe au temps demandé.", d_ctab[n]))
    if d_lhr.get(n):
        bl.append(bloc("R-QCM", "Choisis la bonne réponse", "Écris la lettre du mot ou de la forme correcte.", d_lhr[n]))
    if d_gr.get(n):
        bl.append(bloc("R-QCM", "Choisis la bonne forme (accords)", "Écris la lettre de la forme correcte.", d_gr[n]))
    bl.append(bloc("C-TROU", "Complète les mots et les phrases", "Écris le petit mot, la lettre ou la fin du mot qui manque.", d_lhc[n]))
    if d_gvc.get(n):
        bl.append(bloc("C-TROU", "Complète avec le bon mot", "Écris le mot qui manque, bien accordé.", d_gvc[n]))
    if n == 5:
        bl.append(bloc("C-TROU", "Mots à retenir", "Écris le mot qui manque (le sens est donné entre parenthèses).", RETENIR))
    for b in D[n]:
        c = copy.deepcopy(b); c["items"] = strip([i for i in c["items"] if ok(i)])
        if c["items"]: bl.append(c)
    t, th = TITRES[n]
    jours.append(dict(jour=n, titre=t, themes=th, consignes_parent=J1P if n == 1 else STD, blocs=bl))

DOC = dict(quinzaine="Q00", type="diagnostic", forme="A", version_items="v3", date_debut="2026-12-07",
           titre="Test de départ (semaine complète)", jours=jours)
for j in DOC["jours"]:
    for k, b in enumerate(j["blocs"], 1):
        b["id"] = f"B{k}"
        for m, it in enumerate(b["items"], 1):
            it["id"] = f"Q00-J{j['jour']}-{b['id']}-{m:02d}"
            it.setdefault("theme", j["themes"][0]); it.setdefault("difficulte", 2)
            if it["type"] in ("P-DICT", "P-REEC"): it["reponses"] = [it["cible"]]

# ---- Jour 3 : séries de conjugaison complètes (je → ils) sur plusieurs verbes, au présent
SERIE3 = [("V-PRA", "être"), ("V-PR1", "jouer"), ("V-PR1", "manger"), ("V-PR1", "acheter")]
PERS = ["je", "tu", "il", "nous", "vous", "ils"]
_j3 = [j for j in DOC["jours"] if j["jour"] == 3][0]
for _b in _j3["blocs"]:
    if _b["type"] == "C-TAB":
        _b["titre"] = "Conjugaison : écris tout le verbe"
        _b["consigne"] = "Conjugue le verbe au présent, de « je » à « ils »."
        _b["items"] = []
        for _c, _v in SERIE3:
            for _p in PERS:
                _it = v2.tab(_c, _v, "present", _p, cj.forme(_v, "present", _p), theme=_j3["themes"][0])
                _it["groupe"] = _v; _it["difficulte"] = 2
                _b["items"].append(_it)
        for _m, _it in enumerate(_b["items"], 1):
            _it["id"] = f"Q00-J3-{_b['id']}-{_m:02d}"

if __name__ == "__main__":
    with open(SORTIE, "w", encoding="utf-8") as f:
        json.dump(DOC, f, ensure_ascii=False, indent=1)
    print("items :", sum(len(b["items"]) for j in DOC["jours"] for b in j["blocs"]))
