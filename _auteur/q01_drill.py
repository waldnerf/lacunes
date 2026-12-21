"""Q01 — semaine de drill (5 jours) : séries de conjugaison au présent, phrases à sujets variés,
passage au pluriel, passage au féminin / au masculin. Toutes les formes verbales viennent du conjugueur de référence."""
import json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, "scripts"))
import conjugueur as cj
PERS = cj.PERS

# --- noeud (feuille de la taxonomie) et compétence de chaque verbe
def noeud(v):
    if v in ("être", "avoir", "aller"): return "V-PRA", "V.PRES.AUX"
    if v.startswith(("se ", "s'")): return "V-PR3", "V.PRES.PRON"
    if v in ("courir",): return "V-PR3", "V.PRES.IRR"
    if v.endswith("dre"): return "V-PR3", "V.PRES.DRE"
    if v.endswith("yer"): return "V-PR1", "V.PRES.YER"
    if v in cj._INST: return "V-PR1", "V.PRES.INST"
    if v.endswith(("cer", "ger")): return "V-PR1", "V.PRES.CG"
    if v.endswith("ir"): return "V-PR2", "V.PRES.IR"
    return "V-PR1", "V.PRES.ER"

# --- fin de phrase qui va avec n'importe quel sujet
PRED = {
 "jouer": "au foot dans la cour", "chanter": "une chanson dans la classe", "regarder": "le match à la télé", "aimer": "les histoires de chevaliers",
 "commencer": "le match à neuf heures", "manger": "une soupe à midi", "lancer": "la balle au gardien", "ranger": "les livres dans le cartable",
 "nager": "dans la rivière", "partager": "des bonbons avec tout le monde",
 "finir": "le repas avant les autres", "choisir": "un livre à la bibliothèque", "grandir": "vite chaque année", "réussir": "le saut sans aide",
 "remplir": "le seau d'eau", "obéir": "au chef de l'équipe", "applaudir": "les artistes à la fin", "rougir": "très vite",
 "prendre": "le bus devant l'école", "apprendre": "une poésie par cœur", "comprendre": "la règle du jeu", "entendre": "un bruit dans la cave",
 "répondre": "à la question du maître", "attendre": "le train sur le quai", "descendre": "l'escalier en courant", "vendre": "des gâteaux au marché",
 "perdre": "souvent un gant", "rendre": "le livre à la bibliothèque",
 "lever": "la main pour répondre", "acheter": "du pain à la boulangerie", "jeter": "un papier dans la poubelle", "appeler": "un ami au téléphone",
 "préférer": "le chocolat noir", "nettoyer": "la table après le repas", "envoyer": "une lettre à un ami", "employer": "des mots simples",
 "répéter": "la leçon à voix haute", "appuyer": "sur le bouton rouge",
 "être": "à la maison ce soir", "avoir": "un chien noir", "aller": "à la piscine le mercredi", "courir": "autour du stade",
 "se laver": "les mains avant le repas", "se lever": "tôt le matin", "s'habiller": "vite pour l'école", "se coucher": "tard le samedi",
 "se dépêcher": "pour ne pas arriver en retard",
}
# sujets : (texte, personne)
SUJETS = {
 "1s": ["Je"], "2s": ["Tu"], "3s": ["Le chevalier", "Ma sœur", "Le gardien", "Elle", "Le maître", "Mon voisin", "La petite fille", "On"],
 "1p": ["Mon frère et moi", "Léa et moi", "Nous"], "2p": ["Toi et ton ami", "Vous", "Ton frère et toi"],
 "3p": ["Les enfants", "Mes parents", "Pierre et Léa", "Elles", "Les chevaliers", "Les élèves", "Ils"],
}
ELIDE = tuple("aeéèêiouyh")

def phrase(verbe, sujet, p):
    f = cj.forme(verbe, "present", p)
    if sujet == "Je" and f[0] in ELIDE: debut = "J’___"
    else: debut = sujet + " ___"
    return f"{debut} {PRED[verbe]}.".replace("'", "’"), f

def aide_verbe(v): return v

def items_phrases(verbes, jour, bloc, n, decal):
    """n phrases : les 6 personnes reviennent, les sujets tournent ; les verbes alternent."""
    ordre = (PERS * 3)
    ordre = ordre[decal % 6:] + ordre[:decal % 6]
    out = []; comptes = {p: 0 for p in PERS}
    for k in range(n):
        p = ordre[k]; v = verbes[(k + decal) % len(verbes)]
        sujets = SUJETS[p]; s = sujets[(comptes[p] + decal) % len(sujets)]; comptes[p] += 1
        enonce, rep = phrase(v, s, p)
        c, nd = noeud(v)
        r = [rep] + ([rep.replace("’", "'")] if "’" in rep else [])
        pron = {"1s": "je", "2s": "tu", "3s": "il / elle / on", "1p": "nous", "2p": "vous", "3p": "ils / elles"}[p]
        out.append({"competence": c, "format": "C", "type": "C-TROU", "enonce": enonce, "reponses": r, "aide": v,
                    "justification": f"{s} = {pron} → {rep}", "theme": "mix", "difficulte": 2, "noeud": nd})
    return out

def items_tab(verbes):
    out = []
    for v in verbes:
        c, nd = noeud(v)
        for p, f in zip(PERS, cj.conjugue(v, "present")):
            out.append({"competence": c, "format": "C", "type": "C-TAB", "verbe": v, "temps": "present", "personne": {"3s": "il"}.get(p, p) if False else cj.PRONOMS[p],
                        "reponses": [f], "groupe": v, "theme": "mix", "difficulte": 2, "noeud": nd})
    return out

def items_qcm(verbes, n, decal):
    paires = [("3s", "3p"), ("3p", "3s"), ("1s", "3s"), ("2s", "3s"), ("1p", "2p"), ("3p", "3s"), ("2p", "1p"), ("3s", "3p")]
    out = []
    for k in range(n):
        v = verbes[(k + decal) % len(verbes)]
        if v.startswith(("se ", "s'")): v = [x for x in verbes if not x.startswith(("se ", "s'"))][k % 3]
        p, q = paires[(k + decal) % len(paires)]
        s = SUJETS[p][(k + decal) % len(SUJETS[p])]
        f, g = cj.forme(v, "present", p), cj.forme(v, "present", q)
        if f == g: continue
        deb = "J’{}" if s == "Je" and f[0] in ELIDE else s + " {}"
        c, nd = noeud(v)
        pron = {"1s": "je", "2s": "tu", "3s": "il / elle", "1p": "nous", "2p": "vous", "3p": "ils / elles"}[p]
        out.append({"competence": c, "format": "R", "type": "R-QCM", "enonce": f"{deb} {PRED[v]}.".replace("'", "’"), "options": [f, g], "reponses": [f],
                    "justification": f"{s} = {pron} → {f}", "theme": "mix", "difficulte": 2, "noeud": nd})
    return out

# --- mots : pluriel
PLURIEL = {  # singulier → pluriel (tous réguliers : on ajoute -s)
 1: [("le chien", "les chiens"), ("la balle ronde", "les balles rondes"), ("un château fort", "des châteaux forts"), ("ma sœur", "mes sœurs"), ("l’enfant content", "les enfants contents")],
 2: [("un ami fort", "des amis forts"), ("la petite fille", "les petites filles"), ("son voisin", "ses voisins"), ("une rivière claire", "des rivières claires"), ("le chevalier noir", "les chevaliers noirs")],
 3: [("un élève sage", "des élèves sages"), ("la porte ouverte", "les portes ouvertes"), ("mon cousin", "mes cousins"), ("le long chemin", "les longs chemins"), ("une cave sombre", "des caves sombres")],
 4: [("le lion cruel", "les lions cruels"), ("une robe rouge", "des robes rouges"), ("ton copain", "tes copains"), ("la maison blanche", "les maisons blanches"), ("un village calme", "des villages calmes")],
 5: [("le gardien fort", "les gardiens forts"), ("une lampe jaune", "des lampes jaunes"), ("sa tante", "ses tantes"), ("l’oncle gentil", "les oncles gentils"), ("la ferme rouge", "les fermes rouges")],
}
# --- mots : féminin / masculin  (direction, masc, fém, compétence)
FM = {
 1: [("F", "un voisin", "une voisine", "G-GR"), ("F", "un marchand", "une marchande", "G-GR"), ("F", "un élève", "une élève", "G-GR"), ("F", "un cousin", "une cousine", "G-GR"), ("F", "un ami", "une amie", "G-GR"), ("M", "une copine", "un copain", "G-GR")],
 2: [("F", "un fermier", "une fermière", "G-FEMX"), ("F", "un boulanger", "une boulangère", "G-FEMX"), ("F", "un nageur", "une nageuse", "G-FEMX"), ("F", "un danseur", "une danseuse", "G-FEMX"), ("M", "une cuisinière", "un cuisinier", "G-FEMX"), ("M", "une joueuse", "un joueur", "G-FEMX")],
 3: [("F", "un chanteur", "une chanteuse", "G-FEMX"), ("F", "un acteur", "une actrice", "G-FEMX"), ("F", "un directeur", "une directrice", "G-FEMX"), ("M", "une conductrice", "un conducteur", "G-FEMX"), ("M", "une cousine", "un cousin", "G-GR"), ("M", "une étrangère", "un étranger", "G-FEMX")],
 4: [("F", "un lion", "une lionne", "G-FEMX"), ("F", "un patron", "une patronne", "G-FEMX"), ("F", "un champion", "une championne", "G-FEMX"), ("F", "un gardien", "une gardienne", "G-FEMX"), ("M", "une chienne", "un chien", "G-FEMX"), ("M", "une princesse", "un prince", "G-FEMX")],
 5: [("F", "un veuf", "une veuve", "G-FEMX"), ("F", "un sportif", "une sportive", "G-FEMX"), ("F", "un roi", "une reine", "G-FEMX"), ("M", "une jument", "un étalon", "G-FEMX"), ("M", "une brebis", "un bélier", "G-FEMX"), ("M", "une sorcière", "un sorcier", "G-FEMX")],
}
# --- phrases à transformer : (consigne, énoncé, réponse, [(cible, compétence)])
GN, SV, FG, FX = "G-NB", "G-SV", "G-GR", "G-FEMX"
REEC = {
 1: [("Mets au pluriel : Les …", "Le petit chien joue dans le jardin.", "Les petits chiens jouent dans le jardin.", [("petits", GN), ("chiens", GN), ("jouent", SV)]),
     ("Mets au pluriel : Les …", "La grande sœur chante une chanson.", "Les grandes sœurs chantent une chanson.", [("grandes", GN), ("sœurs", GN), ("chantent", SV)]),
     ("Mets au pluriel : Les …", "Le chevalier fort commence le combat.", "Les chevaliers forts commencent le combat.", [("chevaliers", GN), ("forts", GN), ("commencent", SV)])],
 2: [("Mets au féminin : La …", "Le voisin est content.", "La voisine est contente.", [("voisine", FG), ("contente", FG)]),
     ("Mets au féminin : La …", "Le boulanger est sérieux.", "La boulangère est sérieuse.", [("boulangère", FX), ("sérieuse", FX)]),
     ("Mets au féminin : La …", "Le nageur est courageux.", "La nageuse est courageuse.", [("nageuse", FX), ("courageuse", FX)])],
 3: [("Mets au pluriel : Les …", "Le garçon prend le bus.", "Les garçons prennent le bus.", [("garçons", GN), ("prennent", SV)]),
     ("Mets au pluriel : Les …", "L’élève entend la cloche.", "Les élèves entendent la cloche.", [("élèves", GN), ("entendent", SV)]),
     ("Mets au pluriel : Mes …", "Ma cousine répond au maître.", "Mes cousines répondent au maître.", [("Mes", GN), ("cousines", GN), ("répondent", SV)])],
 4: [("Mets au féminin : La …", "Le lion est cruel.", "La lionne est cruelle.", [("lionne", FX), ("cruelle", FX)]),
     ("Mets au féminin : La …", "Le patron est muet.", "La patronne est muette.", [("patronne", FX), ("muette", FX)]),
     ("Mets au masculin : Le …", "La princesse est gentille.", "Le prince est gentil.", [("prince", FX), ("gentil", FX)])],
 5: [("Mets au pluriel : Les …", "Le voisin a un chien noir.", "Les voisins ont un chien noir.", [("voisins", GN), ("ont", SV)]),
     ("Mets au pluriel : Les …", "La petite fille va à la piscine.", "Les petites filles vont à la piscine.", [("petites", GN), ("filles", GN), ("vont", SV)]),
     ("Mets au pluriel : Mes …", "Mon frère se lève tôt.", "Mes frères se lèvent tôt.", [("Mes", GN), ("frères", GN), ("lèvent", SV)]),
     ("Mets au féminin : La …", "Le directeur est sportif.", "La directrice est sportive.", [("directrice", FX), ("sportive", FX)]),
     ("Mets au masculin : Le …", "La reine est douce.", "Le roi est doux.", [("roi", FX), ("doux", FX)])],
}

JOURS = [
 {"titre": "Premier groupe : -er, -cer, -ger", "verbes_tab": ["jouer", "chanter", "commencer", "manger"], "phr": ["jouer", "chanter", "regarder", "commencer", "manger", "lancer", "nager", "ranger"],
  "fiche": "E6, E7", "rappel": "Terminaisons du 1er groupe : -e, -es, -e, -ons, -ez, -ent. Avec -cer : nous commençons (cédille devant a, o, u). Avec -ger : nous mangeons (e muet après le g devant a, o)."},
 {"titre": "Deuxième groupe : -ir (finir)", "verbes_tab": ["finir", "choisir", "grandir", "réussir"], "phr": ["finir", "choisir", "grandir", "réussir", "remplir", "obéir", "jouer", "manger"],
  "fiche": "E6", "rappel": "Terminaisons du 2e groupe : -is, -is, -it, -issons, -issez, -issent. On entend « iss » au pluriel."},
 {"titre": "Troisième groupe : verbes en -dre", "verbes_tab": ["prendre", "apprendre", "entendre", "répondre"], "phr": ["prendre", "apprendre", "comprendre", "entendre", "répondre", "attendre", "descendre", "vendre"],
  "fiche": "E8", "rappel": "Au singulier, on garde le d : je prends, tu prends, il prend. Au pluriel : comme apprendre (nous apprenons, ils apprennent : on perd le d et on double le n) ou comme répondre (nous répondons, ils répondent : on garde le d)."},
 {"titre": "Radical qui change : è, double consonne, -yer", "verbes_tab": ["lever", "préférer", "jeter", "appeler"], "phr": ["lever", "acheter", "jeter", "appeler", "préférer", "nettoyer", "envoyer", "choisir"],
  "fiche": "E9, E10", "rappel": "e / é devient è aux personnes du singulier et à ils (je lève, ils lèvent). Jeter et appeler doublent le t / le l (je jette, j’appelle). Les verbes en -yer changent y en i, sauf à nous et vous (je nettoie, nous nettoyons)."},
 {"titre": "Mélange : être, avoir, aller, courir, pronominaux", "verbes_tab": ["être", "avoir", "aller", "courir", "se laver"], "n_phr": 8, "n_mots": 4,
  "phr": ["être", "avoir", "aller", "courir", "se laver", "se lever", "s'habiller", "prendre", "finir", "manger"],
  "fiche": "E6, E11", "rappel": "Être, avoir, aller : à connaître par cœur. Un verbe pronominal est toujours précédé d’un pronom de la même personne que le sujet : je me, tu te, il se, nous nous, vous vous, ils se."},
]
RETOUR = {2: ["jouer", "manger"], 3: ["finir", "chanter"], 4: ["prendre", "finir", "jouer"], 5: []}  # verbes déjà vus, repris dans les phrases

def construire():
    jours, noeuds = [], {}
    for n, J in enumerate(JOURS, 1):
        blocs = []
        def bloc(b, items):
            b["id"] = f"B{len(blocs)+1}"
            for k, it in enumerate(items, 1):
                it["id"] = f"Q01-J{n}-{b['id']}-{k:02d}"; noeuds[it["id"]] = it.get("noeud") or ("G.NB" if it["competence"] == "G-NB" else None)
            b["items"] = items; blocs.append(b)
        bloc({"type": "C-TAB", "titre": "Série : conjugue de je à ils", "consigne": "Écris les 6 formes du verbe au présent."}, items_tab(J["verbes_tab"]))
        bloc({"type": "C-TROU", "titre": "Phrases : trouve le bon pronom, puis conjugue",
              "consigne": "Remplace le sujet par un pronom (je, tu, il, elle, nous, vous, ils, elles), puis écris le verbe au présent."},
             items_phrases(J["phr"], n, 2, J.get("n_phr", 12), n * 2))
        bloc({"type": "R-QCM", "titre": "Choisis la bonne forme", "consigne": "Écris la lettre de la forme correcte."}, items_qcm(J["phr"], 6, n))
        bloc({"type": "C-TROU", "titre": "Au pluriel", "consigne": "Écris le groupe de mots au pluriel."},
             [{"competence": "G-NB", "format": "C", "type": "C-TROU", "enonce": f"{s} → ___", "reponses": [p.split(' ', 1)[1] if p.split(' ', 1)[0] in ('les', 'des', 'mes', 'tes', 'ses') and False else p], "aide": "pense au déterminant, au nom et à l’adjectif", "theme": "mix", "difficulte": 2, "noeud": "G.NB"} for s, p in PLURIEL[n][:J.get("n_mots", 5)]])
        fm = []
        for sens, source, rep, c in FM[n][:J.get("n_mots", 6)]:   # (sens, mot de départ, réponse, compétence)
            enonce = f"{source} → ___"
            fm.append({"competence": c, "format": "C", "type": "C-TROU", "enonce": enonce.strip(), "reponses": [rep], "aide": "au féminin" if sens == "F" else "au masculin", "theme": "mix", "difficulte": 2, "noeud": "G.GR" if c == "G-GR" else "G.FEMX"})
        bloc({"type": "C-TROU", "titre": "Au féminin ou au masculin", "consigne": "Écris le mot ou le groupe de mots demandé."}, fm)
        phrases, its = [], []
        for k, (cons, en, rep, cibles) in enumerate(REEC[n], 1):
            pid = f"P{k}"; phrases.append({"id": pid, "consigne": cons, "enonce": en, "reponse": rep})
            for c, comp in cibles:
                its.append({"competence": comp, "format": "P", "type": "P-REEC", "phrase": pid, "cible": c, "reponses": [c], "theme": "mix", "difficulte": 2,
                            "noeud": {"G-NB": "G.NB", "G-SV": "G.SV", "G-GR": "G.GR", "G-FEMX": "G.FEMX"}[comp]})
        bloc({"type": "P-REEC", "titre": "Transforme la phrase", "consigne": "Récris chaque phrase en suivant la consigne.", "phrases": phrases}, its)
        jours.append({"jour": n, "titre": J["titre"], "themes": ["mix"],
                      "consignes_parent": [f"Rappel (3 min, de mémoire) : demande à l’enfant la règle du jour, puis vérifie avec la fiche du cahier ({J['fiche']}). {J['rappel']}",
                                           "Séries : l’enfant écrit les 6 formes sans regarder le cahier. Phrases : il dit d’abord à voix haute par quel pronom il remplace le sujet (« les enfants, c’est ils »).",
                                           "Pas d’aide pendant les exercices : on corrige ensemble à la fin, et on réécrit les formes ratées."],
                      "blocs": blocs})
    return {"quinzaine": "Q01", "type": "drill", "forme": "drill", "version_items": "v1", "date_debut": "2026-12-22",
            "titre": "Drill du présent : séries, phrases, pluriel, féminin et masculin", "jours": jours}, noeuds

if __name__ == "__main__":
    doc, noeuds = construire()
    json.dump(doc, open(os.path.join(R, "app", "data", "semaines", "Q01.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    json.dump({k: v for k, v in noeuds.items() if v}, open(os.path.join(R, "app", "data", "semaines", "Q01.noeuds.json"), "w", encoding="utf8"), ensure_ascii=False, indent=0)
    nb = [sum(len(b["items"]) for b in j["blocs"]) for j in doc["jours"]]
    print("items par jour", nb)
