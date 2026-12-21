"""Conjugueur de référence (contrôle A-5 / A-11). Bibliothèque standard uniquement.

Couvre : verbes en -er à radical stable (avec -cer / -ger), verbes en -ir en -issant, être, avoir, aller.
Temps : present, imparfait, futur, conditionnel, passe_simple, passe_compose, futur_proche, imperatif.
Personnes : 1s 2s 3s 1p 2p 3p.
"""

PERS = ["1s", "2s", "3s", "1p", "2p", "3p"]
PRONOMS = {"1s": "je", "2s": "tu", "3s": "il", "1p": "nous", "2p": "vous", "3p": "ils"}
ALIAS_PRONOMS = {"je": "1s", "j'": "1s", "tu": "2s", "il": "3s", "elle": "3s", "on": "3s",
                 "nous": "1p", "vous": "2p", "ils": "3p", "elles": "3p"}
TEMPS = ["present", "imparfait", "futur", "conditionnel", "passe_simple", "passe_compose",
         "futur_proche", "imperatif"]

IRR = {
    "être": {
        "present": ["suis", "es", "est", "sommes", "êtes", "sont"],
        "imparfait": ["étais", "étais", "était", "étions", "étiez", "étaient"],
        "futur": ["serai", "seras", "sera", "serons", "serez", "seront"],
        "conditionnel": ["serais", "serais", "serait", "serions", "seriez", "seraient"],
        "passe_simple": ["fus", "fus", "fut", "fûmes", "fûtes", "furent"],
        "imperatif": [None, "sois", None, "soyons", "soyez", None],
        "pp": "été", "aux": "avoir",
    },
    "avoir": {
        "present": ["ai", "as", "a", "avons", "avez", "ont"],
        "imparfait": ["avais", "avais", "avait", "avions", "aviez", "avaient"],
        "futur": ["aurai", "auras", "aura", "aurons", "aurez", "auront"],
        "conditionnel": ["aurais", "aurais", "aurait", "aurions", "auriez", "auraient"],
        "passe_simple": ["eus", "eus", "eut", "eûmes", "eûtes", "eurent"],
        "imperatif": [None, "aie", None, "ayons", "ayez", None],
        "pp": "eu", "aux": "avoir",
    },
    "aller": {
        "present": ["vais", "vas", "va", "allons", "allez", "vont"],
        "imparfait": ["allais", "allais", "allait", "allions", "alliez", "allaient"],
        "futur": ["irai", "iras", "ira", "irons", "irez", "iront"],
        "conditionnel": ["irais", "irais", "irait", "irions", "iriez", "iraient"],
        "passe_simple": ["allai", "allas", "alla", "allâmes", "allâtes", "allèrent"],
        "imperatif": [None, "va", None, "allons", "allez", None],
        "pp": "allé", "aux": "être",
    },
}

# Verbes en -er à radical instable : présent seulement (périmètre 4e primaire). Formes écrites à la main.
_INST = {
    "appeler": ["appelle", "appelles", "appelle", "appelons", "appelez", "appellent"],
    "jeter": ["jette", "jettes", "jette", "jetons", "jetez", "jettent"],
    "acheter": ["achète", "achètes", "achète", "achetons", "achetez", "achètent"],
    "lever": ["lève", "lèves", "lève", "levons", "levez", "lèvent"],
    "préférer": ["préfère", "préfères", "préfère", "préférons", "préférez", "préfèrent"],
    "répéter": ["répète", "répètes", "répète", "répétons", "répétez", "répètent"],
    "nettoyer": ["nettoie", "nettoies", "nettoie", "nettoyons", "nettoyez", "nettoient"],
    "envoyer": ["envoie", "envoies", "envoie", "envoyons", "envoyez", "envoient"],
    "employer": ["emploie", "emploies", "emploie", "employons", "employez", "emploient"],
    "protéger": ["protège", "protèges", "protège", "protégeons", "protégez", "protègent"],
}
for _v, _f in _INST.items():
    IRR[_v] = {"present": _f, "pp": _v[:-2] + "é", "aux": "avoir"}

# Verbes en -yer (y -> i devant un e muet) : présent seulement
for _v in ("appuyer", "essuyer", "ennuyer"):
    _r = _v[:-3]
    IRR[_v] = {"present": [_r + "ie", _r + "ies", _r + "ie", _r + "yons", _r + "yez", _r + "ient"], "pp": _v[:-2] + "é", "aux": "avoir"}

# Verbes en -dre (présent seulement). prendre et ses dérivés : double n à la 3e personne du pluriel.
for _v in ("prendre", "apprendre", "comprendre"):
    _r = _v[:-5]
    IRR[_v] = {"present": [_r + "ends", _r + "ends", _r + "end", _r + "enons", _r + "enez", _r + "ennent"], "pp": _r + "is", "aux": "avoir"}
for _v in ("entendre", "répondre", "attendre", "descendre", "vendre", "perdre", "rendre"):
    _r = _v[:-2]
    IRR[_v] = {"present": [_r + "s", _r + "s", _r, _r + "ons", _r + "ez", _r + "ent"], "pp": _r + "u", "aux": "avoir"}
# 3e groupe en -ir
IRR["courir"] = {"present": ["cours", "cours", "court", "courons", "courez", "courent"], "pp": "couru", "aux": "avoir"}

VERBES_ETRE = {"aller", "arriver", "entrer", "rester", "tomber", "monter", "passer_", "partir", "venir"}


def _adapte(rad, terminaison):
    """-cer -> ç devant a/o ; -ger -> ge devant a/o."""
    if terminaison and terminaison[0] in "aoâ":
        if rad.endswith("c"):
            return rad[:-1] + "ç" + terminaison
        if rad.endswith("g"):
            return rad + "e" + terminaison
    return rad + terminaison


def _simple_er(inf, temps):
    rad = inf[:-2]
    T = {
        "present": ["e", "es", "e", "ons", "ez", "ent"],
        "imparfait": ["ais", "ais", "ait", "ions", "iez", "aient"],
        "passe_simple": ["ai", "as", "a", "âmes", "âtes", "èrent"],
    }
    if temps in T:
        return [_adapte(rad, t) for t in T[temps]]
    if temps == "futur":
        return [inf + t for t in ["ai", "as", "a", "ons", "ez", "ont"]]
    if temps == "conditionnel":
        return [inf + t for t in ["ais", "ais", "ait", "ions", "iez", "aient"]]
    if temps == "imperatif":
        p = _simple_er(inf, "present")
        return [None, p[0], None, p[3], p[4], None]
    raise ValueError(temps)


def _simple_ir(inf, temps):
    rad = inf[:-2]
    T = {
        "present": ["is", "is", "it", "issons", "issez", "issent"],
        "imparfait": ["issais", "issais", "issait", "issions", "issiez", "issaient"],
        "passe_simple": ["is", "is", "it", "îmes", "îtes", "irent"],
    }
    if temps in T:
        return [rad + t for t in T[temps]]
    if temps == "futur":
        return [inf + t for t in ["ai", "as", "a", "ons", "ez", "ont"]]
    if temps == "conditionnel":
        return [inf + t for t in ["ais", "ais", "ait", "ions", "iez", "aient"]]
    if temps == "imperatif":
        p = _simple_ir(inf, "present")
        return [None, p[0], None, p[3], p[4], None]
    raise ValueError(temps)


PRON_REFL = ["me", "te", "se", "nous", "vous", "se"]


def _pronominal(inf, temps):
    """se laver, s'habiller : le pronom fait partie de la forme."""
    base = inf[3:] if inf.startswith("se ") else inf[2:]
    out = []
    for p, f in zip(PRON_REFL, conjugue(base, temps)):
        if f is None:
            out.append(None)
        elif p in ("me", "te", "se") and f[0] in "aeéèêiouyh":
            out.append(p[0] + "\u2019" + f)
        else:
            out.append(p + " " + f)
    return out


def groupe(inf):
    if inf.startswith(("se ", "s'")):
        return "pron"
    if inf in IRR:
        return "aux"
    if inf.endswith("er"):
        return "er"
    if inf.endswith("ir"):
        return "ir"
    raise ValueError(f"verbe non couvert : {inf}")


def participe(inf):
    if inf.startswith(("se ", "s'")):
        return participe(inf[3:] if inf.startswith("se ") else inf[2:])
    if inf in IRR:
        return IRR[inf]["pp"]
    return inf[:-2] + ("é" if groupe(inf) == "er" else "i")


def auxiliaire(inf):
    if inf in IRR:
        return IRR[inf]["aux"]
    return "être" if inf in VERBES_ETRE else "avoir"


def conjugue(inf, temps):
    """Renvoie la liste des 6 formes (sans pronom). Temps composés : 'ai joué', 'vais jouer'."""
    if temps == "passe_compose":
        aux = conjugue(auxiliaire(inf), "present")
        pp = participe(inf)
        return [f"{a} {pp}" for a in aux]
    if temps == "futur_proche":
        return [f"{a} {inf}" for a in IRR["aller"]["present"]]
    if inf.startswith(("se ", "s'")):
        return _pronominal(inf, temps)
    if inf in IRR:
        return list(IRR[inf][temps])
    g = groupe(inf)
    return _simple_er(inf, temps) if g == "er" else _simple_ir(inf, temps)


def forme(inf, temps, personne):
    if personne in ALIAS_PRONOMS:
        personne = ALIAS_PRONOMS[personne]
    return conjugue(inf, temps)[PERS.index(personne)]


def toutes_formes(inf, temps_liste):
    """Ensemble des mots (simples) produits par ces temps, pour la détection A-11."""
    out = set()
    for t in temps_liste:
        if t in ("passe_compose", "futur_proche"):
            continue
        for f in conjugue(inf, t):
            if f:
                out.add(f)
    return out


def avec_pronom(personne, f):
    p = PRONOMS[personne]
    if p == "je" and f and f[0] in "aeéèêiouyh":
        return "j'" + f
    return f"{p} {f}"


if __name__ == "__main__":
    import sys
    v = sys.argv[1] if len(sys.argv) > 1 else "manger"
    for t in TEMPS:
        print(t, conjugue(v, t))
