"""Q00 — diagnostic, forme A (périmètre T1). Source auteur de quinzaines/Q00-diagnostic/items.json.
Une fois validé, items.json est la source de vérité (ce script n'est relancé que pour une nouvelle version)."""
import json, os, sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.join(RACINE, "quinzaines", "Q00-diagnostic", "items.json")

def qcm(c, enonce, options, rep, theme, just=""):
    return dict(competence=c, format="R", type="R-QCM", enonce=enonce, options=options, reponses=[rep], justification=just, theme=theme)

def trou(c, enonce, rep, theme, just="", aide=None):
    return dict(competence=c, format="C", type="C-TROU", enonce=enonce, reponses=rep if isinstance(rep, list) else [rep], aide=aide, justification=just, theme=theme)

def ident(c, enonce, rep, theme, fmt="R", typ="R-ID", just=""):
    return dict(competence=c, format=fmt, type=typ, enonce=enonce, reponses=[rep], justification=just, theme=theme)

def tab(c, verbe, temps, pers, rep, theme="mix"):
    return dict(competence=c, format="C", type="C-TAB", verbe=verbe, temps=temps, personne=pers, reponses=[rep], theme=theme)

def dic(c, cible, occ=1):
    return dict(competence=c, format="P", type="P-DICT", cible=cible, occurrence=occ)

def reec(c, phrase, cible):
    return dict(competence=c, format="P", type="P-REEC", phrase=phrase, cible=cible)

# ---------------------------------------------------------------- JOUR 1
D1 = ("Le chevalier et son écuyer sont au château. Ils ont rangé les lances dans la grange. "
      "Où est le garçon ? Il est à la rivière avec le cheval gris, ou dans le champ. "
      "Le guerrier a un bouclier rond et une longue épée. On va manger une soupe de poisson dans la cuisine. "
      "L'écuyer commence à trembler, car le dragon arrive !")

J1 = dict(jour=1, titre="Les mots et les homophones", themes=["chevaliers", "animaux"],
  consignes_parent=["Pas d'aide pendant le test : si l'enfant bloque, il passe à la suite.",
                    "Lis chaque dictée une fois en entier, puis dicte par petits groupes de mots, 2 fois chacun.",
                    "Ne corrige pas pendant la séance : la correction se fait ensuite avec le corrigé."],
  blocs=[
   dict(id="B1", type="PHONO", titre="Écoute et écris", consigne="Écris les mots que tu entends.",
        consigne_parent="Ce sont de vrais mots. Lis chaque mot 2 fois, en articulant bien. Compte juste toute écriture qui se lit exactement pareil (ex. « volkan » pour volcan).",
        items=[dict(competence="PHONO", format="P", type="PHONO", cible=m, reponses=[m]) for m in
               ["pirate", "melon", "volcan", "navire", "tortue", "fourmi", "cobra", "radis"]]),
   dict(id="B2", type="P-DICT", titre="Dictée", consigne="Écris la dictée.", texte=D1, lignes=9,
        consigne_parent="Dicte lentement. À la fin, laisse 1 minute de relecture.",
        items=[dic("H-ET","et"), dic("H-SON","son"), dic("H-SON","sont"), dic("H-ON","ont"), dic("H-ER","rangé"),
               dic("G-NB","lances"), dic("L-USU","dans"), dic("L-GGE","grange"), dic("H-OU","Où"), dic("L-CC","garçon"),
               dic("H-ET","est",2), dic("H-A","à",1), dic("L-USU","avec"), dic("L-MUET","gris"), dic("H-OU","ou"),
               dic("L-MBP","champ"), dic("L-GGU","guerrier"), dic("H-A","a",1), dic("L-MUET","rond"), dic("L-GGU","longue"),
               dic("H-ON","On"), dic("H-ER","manger"), dic("L-SSS","poisson"), dic("L-SSS","cuisine"),
               dic("L-CC","commence"), dic("L-MBP","trembler"), dic("L-USU","car")]),
   dict(id="B3", type="R-QCM", titre="Entoure la bonne réponse", consigne="Entoure le mot ou la forme correcte.",
        items=[
          qcm("L-CC", "Le {} répare le mur.", ["maçon", "macon"], "maçon", "animaux"),
          qcm("L-CC", "Le singe mange une {} à la vanille.", ["glace", "glaçe"], "glace", "animaux"),
          qcm("L-GGE", "Un {} se pose sur le toit.", ["pigeon", "pigon"], "pigeon", "animaux"),
          qcm("L-GGE", "Le phoque saute dans l'eau : quel beau {} !", ["plongeon", "plongon"], "plongeon", "animaux"),
          qcm("L-GGU", "Le {} est un animal très rapide.", ["guépard", "gépard"], "guépard", "animaux"),
          qcm("L-GGU", "La pie cache une {} dans son nid.", ["bague", "bage"], "bague", "animaux"),
          qcm("L-SSS", "Le chat regarde le {} rouge dans le bocal.", ["poisson", "poison"], "poisson", "animaux"),
          qcm("L-SSS", "Un {} chante dans l'arbre.", ["oiseau", "oisseau"], "oiseau", "animaux"),
          qcm("L-MBP", "Le hibou vole près de la {}.", ["lampe", "lanpe"], "lampe", "animaux"),
          qcm("L-MBP", "Le lézard se cache à l'{}.", ["ombre", "onbre"], "ombre", "animaux"),
          qcm("L-MUET", "Le {} attrape une poule.", ["renard", "renar"], "renard", "animaux"),
          qcm("L-MUET", "Le {} hurle dans la forêt.", ["loup", "lou"], "loup", "animaux"),
          qcm("H-A", "Le lion {} une grande crinière.", ["a", "à"], "a", "animaux", "on peut dire « avait »"),
          qcm("H-A", "Le singe grimpe {} l'arbre.", ["a", "à"], "à", "animaux", "on ne peut pas dire « avait »"),
          qcm("H-ET", "Le chat {} noir.", ["et", "est"], "est", "animaux", "on peut dire « était »"),
          qcm("H-ET", "Le chien {} le chat jouent ensemble.", ["et", "est"], "et", "animaux", "« et puis »"),
          qcm("H-SON", "Les lapins {} dans le pré.", ["son", "sont"], "sont", "animaux", "on peut dire « étaient »"),
          qcm("H-SON", "Le cheval mange {} foin.", ["son", "sont"], "son", "animaux", "on peut dire « mon »"),
          qcm("H-ON", "Les oiseaux {} chanté.", ["on", "ont"], "ont", "animaux", "on peut dire « avaient »"),
          qcm("H-ON", "{} regarde les dauphins.", ["On", "Ont"], "On", "animaux", "on peut dire « il »"),
          qcm("H-OU", "{} se cache le hérisson ?", ["Ou", "Où"], "Où", "animaux", "question sur le lieu"),
          qcm("H-OU", "Tu adores le chat {} le chien ?", ["ou", "où"], "ou", "animaux", "« ou bien »"),
          qcm("H-ER", "Le chat va {} la souris.", ["mangé", "manger"], "manger", "animaux", "on peut dire « vendre »"),
          qcm("H-ER", "Le chien a {} la barrière.", ["sauté", "sauter"], "sauté", "animaux", "on peut dire « vendu »"),
        ]),
   dict(id="B4", type="C-TROU", titre="Complète", consigne="Complète chaque mot ou chaque phrase.",
        items=[
          trou("L-CC", "un gla___on", "ç", "mix", aide="c ou ç"),
          trou("L-CC", "un ___irque", "c", "mix", aide="c ou ç"),
          trou("L-GGE", "un pi___on", "ge", "animaux", aide="g ou ge"),
          trou("L-GGE", "une ___irafe", "g", "animaux", aide="g ou ge"),
          trou("L-GGU", "une va___e", "gu", "mix", aide="g ou gu"),
          trou("L-GGU", "un ___orille", "g", "animaux", aide="g ou gu"),
          trou("L-SSS", "une bro___e à dents", "ss", "mix", aide="s ou ss"),
          trou("L-SSS", "une ro___e rouge", "s", "mix", aide="s ou ss"),
          trou("L-MBP", "une ja___be", "m", "mix", aide="m ou n"),
          trou("L-MBP", "un ma___teau", "n", "mix", aide="m ou n"),
          trou("L-MUET", "un cheval blan___", "c", "chevaliers", "blanche", aide="lettre muette"),
          trou("L-MUET", "un gran___ chevalier", "d", "chevaliers", "grande", aide="lettre muette"),
          trou("H-A", "Le chevalier ___ un casque.", "a", "chevaliers", "avait", aide="a ou à"),
          trou("H-A", "Il galope ___ travers la forêt.", "à", "chevaliers", aide="a ou à"),
          trou("H-ET", "Le dragon ___ très grand.", "est", "chevaliers", "était", aide="et ou est"),
          trou("H-ET", "Le roi ___ la reine dansent.", "et", "chevaliers", "et puis", aide="et ou est"),
          trou("H-SON", "Les chevaliers ___ courageux.", "sont", "chevaliers", "étaient", aide="son ou sont"),
          trou("H-SON", "Le roi porte ___ épée.", "son", "chevaliers", "mon", aide="son ou sont"),
          trou("H-ON", "___ écoute la trompette.", "On", "chevaliers", "il", aide="on ou ont"),
          trou("H-ON", "Les soldats ___ gagné la bataille.", "ont", "chevaliers", "avaient", aide="on ou ont"),
          trou("H-OU", "___ est le trésor ?", "Où", "chevaliers", "lieu", aide="ou ou où"),
          trou("H-OU", "Le chevalier porte une épée ___ une lance.", "ou", "chevaliers", "ou bien", aide="ou ou où"),
          trou("H-ER", "Le chevalier a trouv___ le trésor.", "é", "chevaliers", "vendu", aide="é ou er"),
          trou("H-ER", "Il va retrouv___ son cheval.", "er", "chevaliers", "vendre", aide="é ou er"),
        ]),
  ])

# ---------------------------------------------------------------- JOUR 2
D2 = ("Aujourd'hui, nous sommes au stade. Les joueurs de notre équipe portent des maillots bleus. "
      "La gardienne est grande et forte. Dans les tribunes chantent les spectateurs. Les arbitres sifflent. "
      "Tu es content, car ils vont gagner la coupe ! Les filles adorent le match.")

J2 = dict(jour=2, titre="Les accords et le verbe", themes=["sport", "Romains"],
  consignes_parent=["Même déroulement que le jour 1 : pas d'aide, pas de correction pendant la séance."],
  blocs=[
   dict(id="B1", type="P-DICT", titre="Dictée", consigne="Écris la dictée.", texte=D2, lignes=7,
        consigne_parent="Dicte lentement. À la fin, laisse 1 minute de relecture.",
        items=[dic("L-USU","Aujourd'hui"), dic("V-PRA","sommes"), dic("G-NB","joueurs"), dic("G-SV2","portent"),
               dic("G-NB","maillots"), dic("G-NB","bleus"), dic("G-GR","grande"), dic("H-ET","et"), dic("G-GR","forte"),
               dic("G-SV2","chantent"), dic("G-NB","spectateurs"), dic("G-SV","sifflent"), dic("V-PRA","es"),
               dic("L-USU","car"), dic("V-PRA","vont"), dic("H-ER","gagner"), dic("G-SV","adorent")]),
   dict(id="B2", type="R-ID", titre="Trouve le verbe", consigne="Souligne le verbe conjugué.",
        items=[ident("V-ID", "Les légionnaires marchent sur la route.", "marchent", "Romains"),
               ident("V-ID", "Dans l'arène, le gladiateur salue l'empereur.", "salue", "Romains")]),
   dict(id="B3", type="R-QCM", titre="Quel temps ?", consigne="Entoure le temps du verbe en gras.",
        items=[qcm("V-TPS", "Les Romains **traçaient** des routes.", ["présent", "imparfait", "passé composé", "futur proche"], "imparfait", "Romains"),
               qcm("V-TPS", "Le sénateur **va parler** au peuple.", ["présent", "imparfait", "passé composé", "futur proche"], "futur proche", "Romains"),
               qcm("V-TPS", "Le centurion **est allé** au camp.", ["présent", "imparfait", "passé composé", "futur proche"], "passé composé", "Romains"),
               qcm("V-TPS", "Nous **sommes** dans le palais.", ["présent", "imparfait", "passé composé", "futur proche"], "présent", "Romains")]),
   dict(id="B4", type="R-QCM", titre="Entoure la bonne forme", consigne="Entoure la forme correcte.",
        items=[qcm("G-NB", "Les soldats portent {}.", ["des casques brillants", "des casques brillant"], "des casques brillants", "Romains"),
               qcm("G-NB", "Ils lavent {}.", ["les grands boucliers", "les grand boucliers"], "les grands boucliers", "Romains"),
               qcm("G-GR", "Les Romains tracent {}.", ["une route droite", "une route droit"], "une route droite", "Romains"),
               qcm("G-GR", "Romulus et Rémus regardent {}.", ["la louve grise", "la louve gris"], "la louve grise", "Romains"),
               qcm("G-SV", "Les soldats {} vers le camp.", ["marche", "marchent"], "marchent", "Romains"),
               qcm("G-SV", "Le consul {} au sénat.", ["parle", "parlent"], "parle", "Romains"),
               qcm("G-SV2", "Les chars de l'empereur {} au forum.", ["arrive", "arrivent"], "arrivent", "Romains"),
               qcm("G-SV2", "Dans le cirque {} les chevaux.", ["galope", "galopent"], "galopent", "Romains"),
               qcm("V-PRA", "Nous {} à Rome.", ["somme", "sommes"], "sommes", "Romains"),
               qcm("V-PRA", "Les gladiateurs {} au cirque.", ["vont", "allent"], "vont", "Romains")]),
   dict(id="B5", type="C-TROU", titre="Complète", consigne="Écris le mot qui manque, bien accordé.",
        items=[trou("V-ID", "Les gladiateurs entraient dans l'arène. → infinitif : ___", "entrer", "Romains", aide="infinitif"),
               trou("V-ID", "Le général a gagné la bataille. → infinitif : ___", "gagner", "Romains", aide="infinitif"),
               trou("V-ID", "Nous allons au temple. → infinitif : ___", "aller", "Romains", aide="infinitif"),
               trou("G-NB", "des boucliers ___", "ronds", "Romains", aide="rond"),
               trou("G-NB", "les ___ soldats", "petits", "Romains", aide="petit"),
               trou("G-GR", "une épée ___", "lourde", "Romains", aide="lourd"),
               trou("G-GR", "une tunique ___", "noire", "Romains", aide="noir"),
               trou("G-SV", "Les soldats ___ près du fleuve.", "campent", "Romains", aide="camper, présent"),
               trou("G-SV", "Tu ___ un casque.", "portes", "Romains", aide="porter, présent"),
               trou("G-SV2", "Les chevaux du général ___ vite.", "galopent", "Romains", aide="galoper, présent"),
               trou("G-SV2", "Sur la colline ___ les Romains.", "habitent", "Romains", aide="habiter, présent"),
               trou("V-PRA", "Nous ___ un bouclier.", "avons", "Romains", aide="avoir, présent"),
               trou("V-PRA", "Vous ___ des soldats.", "êtes", "Romains", aide="être, présent"),
               trou("V-PRA", "Je ___ au marché.", "vais", "Romains", aide="aller, présent")]),
   dict(id="B6", type="P-REEC", titre="Transforme", consigne="Récris chaque phrase en suivant la consigne.",
        phrases=[dict(id="P1", consigne="Mets au pluriel : Les …", enonce="Le petit chien noir saute.", reponse="Les petits chiens noirs sautent."),
                 dict(id="P2", consigne="Mets au féminin : La …", enonce="Le voisin est content.", reponse="La voisine est contente.")],
        items=[reec("G-NB","P1","petits"), reec("G-NB","P1","chiens"), reec("G-NB","P1","noirs"), reec("G-SV","P1","sautent"),
               reec("G-GR","P2","voisine"), reec("G-GR","P2","contente")]),
  ])

# ---------------------------------------------------------------- JOUR 3
D3 = ("L'été dernier, nous avons voyagé en Italie. Chaque jour, nous visitions une ville et nous mangions des glaces. "
      "Maintenant, nous commençons un voyage en Espagne. Mon frère a dessiné une carte. Demain, je vais visiter Madrid. "
      "Mes parents vont réserver un hôtel. Les touristes aiment beaucoup ce pays, mais nous mangeons toujours trop !")

J3 = dict(jour=3, titre="Les temps de conjugaison", themes=["pays", "animaux"],
  consignes_parent=["Même déroulement : pas d'aide, pas de correction pendant la séance."],
  blocs=[
   dict(id="B1", type="P-DICT", titre="Dictée", consigne="Écris la dictée.", texte=D3, lignes=8,
        consigne_parent="Dicte lentement. À la fin, laisse 1 minute de relecture.",
        items=[dic("V-PC","avons voyagé"), dic("V-IMP","visitions"), dic("V-IMP","mangions"), dic("L-USU","Maintenant"),
               dic("V-PR1","commençons"), dic("V-PC","a dessiné"), dic("V-FPR","vais visiter"), dic("V-FPR","vont réserver"),
               dic("V-PR1","aiment"), dic("L-USU","beaucoup"), dic("L-GGE","mangeons"), dic("L-USU","toujours"), dic("L-USU","trop")]),
   dict(id="B2", type="R-QCM", titre="Entoure la bonne forme", consigne="Entoure la forme correcte.",
        items=[qcm("V-PR1", "Nous {} des pâtes à Rome.", ["mangons", "mangeons"], "mangeons", "pays"),
               qcm("V-PR1", "Tu {} au football en Belgique.", ["joue", "joues"], "joues", "pays"),
               qcm("V-FPR", "Demain, je {} dans la mer.", ["vais nager", "vais nagé"], "vais nager", "pays"),
               qcm("V-FPR", "Ce soir, ils {} un pont.", ["vont traverser", "vont traversé"], "vont traverser", "pays"),
               qcm("V-PC", "Hier, nous {} Paris.", ["avons visité", "avons visiter"], "avons visité", "pays"),
               qcm("V-PC", "En Australie, tu {} un koala.", ["as rencontré", "es rencontré"], "as rencontré", "pays"),
               qcm("V-IMP", "Autrefois, les éléphants {} en troupeau.", ["marchaient", "marchait"], "marchaient", "animaux"),
               qcm("V-IMP", "L'an dernier, je {} au parc.", ["jouais", "jouait"], "jouais", "pays"),
               qcm("L-USU", "Il y a {} de neige en Suisse.", ["beaucoup", "boucoup"], "beaucoup", "pays"),
               qcm("L-USU", "Les manchots restent {} au froid.", ["toujour", "toujours"], "toujours", "animaux")]),
   dict(id="B3", type="C-TAB", titre="Conjugue", consigne="Conjugue le verbe au temps demandé.",
        items=[tab("V-PR1","chanter","present","tu","chantes"), tab("V-PR1","parler","present","ils","parlent"),
               tab("V-PR1","lancer","present","nous","lançons"), tab("V-PR1","danser","present","vous","dansez"),
               tab("V-IMP","chanter","imparfait","je","chantais"), tab("V-IMP","être","imparfait","nous","étions"),
               tab("V-IMP","avoir","imparfait","ils","avaient"), tab("V-IMP","aller","imparfait","tu","allais"),
               tab("V-IMP","jouer","imparfait","vous","jouiez"),
               tab("V-PC","manger","passe_compose","je","ai mangé"), tab("V-PC","être","passe_compose","nous","avons été"),
               tab("V-PC","avoir","passe_compose","ils","ont eu"), tab("V-PC","aller","passe_compose","il","est allé"),
               tab("V-FPR","jouer","futur_proche","nous","allons jouer"), tab("V-FPR","nager","futur_proche","tu","vas nager"),
               tab("V-FPR","chanter","futur_proche","elles","vont chanter")]),
   dict(id="B4", type="C-TROU", titre="Mots à retenir", consigne="Écris le mot qui manque (le sens est donné entre parenthèses).",
        items=[trou("L-USU", "En Belgique, il y a ___ de pluie.", "beaucoup", "pays", aide="= une grande quantité"),
               trou("L-USU", "___ les vacances, nous avons visité la Grèce.", "Pendant", "pays", aide="= durant")]),
   dict(id="B5", type="P-REEC", titre="Transforme", consigne="Récris chaque phrase en suivant la consigne.",
        phrases=[dict(id="P1", consigne="À l'imparfait :", enonce="Nous jouons au ballon et vous êtes contents.", reponse="Nous jouions au ballon et vous étiez contents."),
                 dict(id="P2", consigne="Au passé composé :", enonce="Le singe mange une banane.", reponse="Le singe a mangé une banane."),
                 dict(id="P3", consigne="Au futur proche :", enonce="Les koalas grimpent.", reponse="Les koalas vont grimper."),
                 dict(id="P4", consigne="Avec « nous » :", enonce="Je range ma chambre.", reponse="Nous rangeons notre chambre.")],
        items=[reec("V-IMP","P1","jouions"), reec("V-IMP","P1","étiez"), reec("V-PC","P2","a mangé"),
               reec("V-FPR","P3","vont grimper"), reec("V-PR1","P4","rangeons")]),
  ])

# ================================================================ EXTENSION v2 (semaine complète)
# Chaque compétence T1 est testée deux fois : les blocs ci-dessus (v1) + les blocs ci-dessous.
D4 = ("Le dauphin est un animal rapide et intelligent. Où habitent les dauphins ? Ils sont dans la mer, près de la plage. "
      "Pendant le spectacle, le guide lance un poisson gris ou un crabe. "
      "Le dauphin passe sous la trompette, montre sa langue et saute de façon amusante. "
      "Un grand nombre d'enfants ont regardé son plongeon et on a crié : bravo ! "
      "Les spectateurs admirent souvent ce dauphin. Il commence à manger, puis il agite sa nageoire pour saluer.")

B_D4 = dict(id="X", type="P-DICT", titre="Dictée du dauphin", consigne="Écris la dictée.", texte=D4, lignes=9,
        consigne_parent="Dicte lentement. À la fin, laisse 1 minute de relecture.",
        items=[dic("H-ET","est"), dic("H-ET","et"), dic("H-OU","Où"), dic("H-OU","ou"), dic("H-SON","sont"), dic("H-SON","son"),
               dic("H-ON","ont"), dic("H-ON","on"), dic("H-A","a"), dic("H-A","à"), dic("H-ER","regardé"), dic("H-ER","manger"),
               dic("L-CC","façon"), dic("L-CC","commence"), dic("L-GGE","plongeon"), dic("L-GGE","nageoire"),
               dic("L-GGU","guide"), dic("L-GGU","langue"), dic("L-SSS","poisson"), dic("L-SSS","passe"),
               dic("L-MBP","nombre"), dic("L-MBP","trompette"), dic("L-MUET","gris"), dic("L-MUET","grand"),
               dic("L-USU","souvent"), dic("L-USU","puis")])

D5 = ("Hier, les joueurs ont gagné le match de rugby. Nous avons porté de lourds sacs verts. "
      "Autrefois, les gladiateurs entraient dans l'arène et le public criait. Aujourd'hui, mes amies sont fières de leur équipe. "
      "Les petites filles du village chantent. Dans le stade entrent les arbitres. "
      "La gardienne arrête les ballons, puis les attaquants marquent un but. Les joueurs saluent la foule. "
      "Après le match, je range mon sac. Vous êtes contents, car nous allons gagner la finale. Demain, tu vas lancer la balle.")

B_D5 = dict(id="X", type="P-DICT", titre="Grande dictée du match", consigne="Écris la dictée.", texte=D5, lignes=11,
        consigne_parent="Dicte lentement. À la fin, laisse 1 minute de relecture.",
        items=[dic("V-PC","ont gagné"), dic("V-PC","avons porté"), dic("G-NB","sacs"), dic("V-IMP","entraient"), dic("V-IMP","criait"),
               dic("V-PRA","sont"), dic("G-GR","fières"), dic("G-GR","petites"), dic("G-SV2","chantent"), dic("G-SV2","entrent"),
               dic("V-PR1","arrête"), dic("G-NB","ballons"), dic("G-SV","marquent"), dic("G-SV","saluent"), dic("V-PR1","range"),
               dic("V-PRA","êtes"), dic("V-FPR","allons gagner"), dic("V-FPR","vas lancer")])

B_QLH = dict(id="X", type="R-QCM", titre="Entoure la bonne réponse", consigne="Entoure le mot ou la forme correcte.",
  items=[
    qcm("L-CC", "Le pêcheur lance un {} dans l'eau.", ["hameçon", "hamecon"], "hameçon", "animaux"),
    qcm("L-CC", "Les joueurs forment un {} autour de l'arbitre.", ["cercle", "çercle"], "cercle", "sport"),
    qcm("L-GGE", "Le dauphin agite sa {}.", ["nageoire", "nagoire"], "nageoire", "animaux"),
    qcm("L-GGE", "La souris est un petit {}.", ["rongeur", "rongur"], "rongeur", "animaux"),
    qcm("L-GGU", "Le chien tire la {}.", ["langue", "lange"], "langue", "animaux"),
    qcm("L-GGU", "Le chevalier suit son {} dans la forêt.", ["guide", "gide"], "guide", "chevaliers"),
    qcm("L-SSS", "Le {} est un bébé poule.", ["poussin", "pousin"], "poussin", "animaux"),
    qcm("L-SSS", "Les sportifs aiment leurs {}.", ["chaussures", "chausures"], "chaussures", "sport"),
    qcm("L-MBP", "Le {} de football gagne la coupe.", ["champion", "chanpion"], "champion", "sport"),
    qcm("L-MBP", "Le cheval a une blessure à la {}.", ["jambe", "janbe"], "jambe", "chevaliers"),
    qcm("L-MUET", "Le chat reste sur le {}.", ["tapis", "tapi"], "tapis", "animaux"),
    qcm("L-MUET", "Le {} chien joue au soleil.", ["petit", "peti"], "petit", "animaux"),
    qcm("H-A", "Les joueurs foncent {} toute vitesse.", ["a", "à"], "à", "sport", "on ne peut pas dire « avait »"),
    qcm("H-A", "Le gardien {} de grandes mains.", ["a", "à"], "a", "sport", "on peut dire « avait »"),
    qcm("H-ET", "Mon cheval {} très rapide.", ["et", "est"], "est", "chevaliers", "on peut dire « était »"),
    qcm("H-ET", "Le guerrier {} le roi arrivent.", ["et", "est"], "et", "chevaliers", "« et puis »"),
    qcm("H-SON", "Les gladiateurs {} courageux.", ["son", "sont"], "sont", "Romains", "on peut dire « étaient »"),
    qcm("H-SON", "Le centurion lève {} bouclier.", ["son", "sont"], "son", "Romains", "on peut dire « mon »"),
    qcm("H-ON", "{} joue au ballon dans la cour.", ["On", "Ont"], "On", "sport", "on peut dire « il »"),
    qcm("H-ON", "Les Romains {} tracé des routes.", ["on", "ont"], "ont", "Romains", "on peut dire « avaient »"),
    qcm("H-OU", "{} habite le lion ?", ["Ou", "Où"], "Où", "animaux", "question sur le lieu"),
    qcm("H-OU", "Tu joues au tennis {} au basket ?", ["ou", "où"], "ou", "sport", "« ou bien »"),
    qcm("H-ER", "Le joueur a {} le ballon.", ["lancé", "lancer"], "lancé", "sport", "on peut dire « vendu »"),
    qcm("H-ER", "Notre équipe va {} la finale.", ["gagné", "gagner"], "gagner", "sport", "on peut dire « vendre »"),
  ])

B_CL = dict(id="X", type="C-TROU", titre="Complète les mots", consigne="Complète chaque mot avec la bonne lettre ou les bonnes lettres.",
  items=[
    trou("L-CC", "la le___on", "ç", "sport", aide="c ou ç"),
    trou("L-CC", "un ___inéma", "c", "pays", aide="c ou ç"),
    trou("L-GGE", "un plon___eur", "g", "sport", aide="g ou ge"),
    trou("L-GGE", "Nous na___ons dans la mer.", "ge", "pays", aide="g ou ge"),
    trou("L-GGU", "une lan___e", "gu", "animaux", aide="g ou gu"),
    trou("L-GGU", "un ___ide", "gu", "chevaliers", aide="g ou gu"),
    trou("L-SSS", "une chau___ure", "ss", "sport", aide="s ou ss"),
    trou("L-SSS", "une mai___on", "s", "chevaliers", aide="s ou ss"),
    trou("L-MBP", "une tro___pette", "m", "chevaliers", aide="m ou n"),
    trou("L-MBP", "un ti___bre", "m", "pays", aide="m ou n"),
    trou("L-MUET", "un tapi___", "s", "animaux", aide="lettre muette"),
    trou("L-MUET", "un bra___", "s", "sport", aide="lettre muette"),
  ])

B_CH = dict(id="X", type="C-TROU", titre="Complète les phrases", consigne="Écris le petit mot ou la fin du verbe qui convient.",
  items=[
    trou("H-A", "Le lion ___ faim.", "a", "animaux", "avait", aide="a ou à"),
    trou("H-A", "Nous allons ___ Rome.", "à", "Romains", aide="a ou à"),
    trou("H-ET", "Le sénateur ___ fatigué.", "est", "Romains", "était", aide="et ou est"),
    trou("H-ET", "Le rugby ___ le tennis sont des sports.", "et", "sport", "et puis", aide="et ou est"),
    trou("H-SON", "Les Romains ___ fiers.", "sont", "Romains", "étaient", aide="son ou sont"),
    trou("H-SON", "Le coureur ferme ___ sac.", "son", "sport", "mon", aide="son ou sont"),
    trou("H-ON", "___ regarde le match.", "On", "sport", "il", aide="on ou ont"),
    trou("H-ON", "Les arbitres ___ sifflé.", "ont", "sport", "avaient", aide="on ou ont"),
    trou("H-OU", "___ habite le tigre ?", "Où", "animaux", "lieu", aide="ou ou où"),
    trou("H-OU", "Le sportif nage dans la mer ___ dans la piscine.", "ou", "sport", "ou bien", aide="ou ou où"),
    trou("H-ER", "Les soldats ont camp___ près du fleuve.", "é", "Romains", "vendu", aide="é ou er"),
    trou("H-ER", "Nous allons jou___ ce soir.", "er", "sport", "vendre", aide="é ou er"),
  ])

B_QGV = dict(id="X", type="R-QCM", titre="Entoure la bonne forme", consigne="Entoure la forme correcte.",
  items=[
    qcm("G-NB", "Les élèves dessinent {}.", ["des cartes", "des carte"], "des cartes", "mix"),
    qcm("G-GR", "La princesse est {}.", ["contente", "content"], "contente", "chevaliers"),
    qcm("G-SV", "Les chevaliers {} au tournoi.", ["participe", "participent"], "participent", "chevaliers"),
    qcm("G-SV2", "Les enfants de ma classe {} bien.", ["dessine", "dessinent"], "dessinent", "mix"),
    qcm("V-PRA", "Les athlètes {} prêts.", ["est", "sont"], "sont", "sport"),
    qcm("V-PRA", "Tu {} un ballon.", ["as", "a"], "as", "sport"),
    qcm("V-PR1", "Je {} la balle.", ["lance", "lances"], "lance", "sport"),
    qcm("V-PC", "Hier, les joueurs {} le match.", ["ont gagné", "ont gagner"], "ont gagné", "sport"),
    qcm("V-FPR", "Ce soir, nous {} au foot.", ["allons jouer", "allons joué"], "allons jouer", "sport"),
    qcm("V-IMP", "Autrefois, les chevaliers {} des armures.", ["portaient", "portait"], "portaient", "chevaliers"),
  ])

B_ID2 = dict(id="X", type="R-ID", titre="Trouve le verbe", consigne="Souligne le verbe conjugué.",
  items=[ident("V-ID", "Les dauphins nagent dans la mer.", "nagent", "animaux"),
         ident("V-ID", "Le tigre attaque le zèbre.", "attaque", "animaux")])

B_TPS2 = dict(id="X", type="R-QCM", titre="Quel temps ?", consigne="Entoure le temps du verbe en gras.",
  items=[qcm("V-TPS", "Le tigre **a mangé** un zèbre.", ["présent", "imparfait", "passé composé", "futur proche"], "passé composé", "animaux"),
         qcm("V-TPS", "Nous **allons nager** demain.", ["présent", "imparfait", "passé composé", "futur proche"], "futur proche", "sport"),
         qcm("V-TPS", "Ils **jouaient** au foot.", ["présent", "imparfait", "passé composé", "futur proche"], "imparfait", "sport")])

B_CGV = dict(id="X", type="C-TROU", titre="Complète avec le bon verbe", consigne="Écris le mot qui manque, bien accordé.",
  items=[
    trou("V-ID", "Les nageurs plongent dans la mer. → infinitif : ___", "plonger", "sport", aide="infinitif"),
    trou("V-ID", "Nous mangions du pain. → infinitif : ___", "manger", "pays", aide="infinitif"),
    trou("G-NB", "des casques ___", "dorés", "Romains", aide="doré"),
    trou("G-GR", "une amie ___", "polie", "mix", aide="poli"),
    trou("G-SV", "Les nageurs ___ dans le bassin.", "plongent", "sport", aide="plonger, présent"),
    trou("G-SV2", "Dans le ciel ___ les oiseaux.", "volent", "animaux", aide="voler, présent"),
    trou("V-PRA", "Tu ___ très fort.", "es", "sport", aide="être, présent"),
    trou("V-PRA", "Elles ___ des raquettes.", "ont", "sport", aide="avoir, présent"),
    trou("V-PR1", "Tu ___ le ballon.", "lances", "sport", aide="lancer, présent"),
    trou("V-PC", "Hier, nous ___ joué au tennis.", "avons", "sport", aide="avoir, passé composé"),
    trou("V-FPR", "Demain, ils ___ gagner.", "vont", "sport", aide="aller, futur proche"),
    trou("V-IMP", "Quand tu étais petit, tu ___ au parc.", "jouais", "pays", aide="jouer, imparfait"),
    trou("L-USU", "Le lion chasse ___ la nuit.", "pendant", "animaux", aide="= durant"),
  ])
B_QUSU = dict(id="X", type="R-QCM", titre="Entoure le bon mot", consigne="Entoure le mot correctement écrit.",
  items=[qcm("L-USU", "Je mange {} du chocolat.", ["parfois", "parfoit"], "parfois", "pays")])

def _bloc(b, titre=None, **kw):
    import copy
    c = copy.deepcopy(b)
    if titre: c["titre"] = titre
    c.update(kw)
    return c

def _split(b, a, z, titre=None):
    c = _bloc(b, titre); c["items"] = c["items"][a:z]; return c

_J1, _J2, _J3 = {b["id"]: b for b in J1["blocs"]}, {b["id"]: b for b in J2["blocs"]}, {b["id"]: b for b in J3["blocs"]}
# réutilisation : on fusionne les petits blocs QCM/trou de même type
_qcm_gv = _bloc(B_QGV); _qcm_gv["items"] += B_QUSU["items"]
_cl_gv = _bloc(B_CGV)

_id_all = _bloc(_J2["B2"]); _id_all["items"] += B_ID2["items"]
_tps_all = _bloc(_J2["B3"]); _tps_all["items"] += B_TPS2["items"]
_qf_all = _bloc(_J2["B4"]); _qf_all["items"] += _J3["B2"]["items"] + _qcm_gv["items"]
STD = ["Même déroulement chaque jour : pas d'aide, pas de correction pendant la séance.", "Si l'enfant bloque, il passe à la suite."]
DOC = dict(quinzaine="Q00", type="diagnostic", forme="A", version_items="v2", date_debut="2026-11-30",
  titre="Test de départ (semaine complète)", jours=[
  dict(jour=1, titre="Mots à écrire, dictée et homophones", themes=["chevaliers", "animaux"], consignes_parent=J1["consignes_parent"],
       blocs=[_J1["B1"], _J1["B2"], _J1["B3"]]),
  dict(jour=2, titre="Les lettres et les petits mots", themes=["chevaliers", "sport"], consignes_parent=STD,
       blocs=[_J1["B4"], B_QLH]),
  dict(jour=3, titre="Dictée du dauphin et mots à compléter", themes=["animaux", "sport"], consignes_parent=STD,
       blocs=[B_D4, B_CL]),
  dict(jour=4, titre="Le verbe, les accords et les petits mots", themes=["sport", "Romains"], consignes_parent=STD,
       blocs=[B_CH, _id_all, _tps_all, _qf_all]),
  dict(jour=5, titre="Les accords", themes=["Romains", "sport"], consignes_parent=STD,
       blocs=[_J2["B1"], _J2["B5"], _J2["B6"], _J3["B4"]]),
  dict(jour=6, titre="Les temps de conjugaison", themes=["pays", "animaux"], consignes_parent=STD,
       blocs=[_J3["B1"], _J3["B3"], _J3["B5"]]),
  dict(jour=7, titre="Grande dictée et verbes", themes=["sport", "Romains"], consignes_parent=STD,
       blocs=[B_D5, _cl_gv]),
])
# blocs ré-identifiés B1.. dans chaque jour
for j in DOC["jours"]:
    for n, b in enumerate(j["blocs"], 1):
        b["id"] = f"B{n}"

# numérotation des ids + thèmes par défaut + difficulté
for j in DOC["jours"]:
    for b in j["blocs"]:
        for n, it in enumerate(b["items"], 1):
            it["id"] = f"Q00-J{j['jour']}-{b['id']}-{n:02d}"
            it.setdefault("theme", j["themes"][0])
            it.setdefault("difficulte", 2)
            if it["type"] in ("P-DICT",):
                it["reponses"] = [it["cible"]]
            if it["type"] == "P-REEC":
                it["reponses"] = [it["cible"]]

if __name__ == "__main__":
    os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
    with open(SORTIE, "w", encoding="utf-8") as f:
        json.dump(DOC, f, ensure_ascii=False, indent=1)
    print("items :", sum(len(b["items"]) for j in DOC["jours"] for b in j["blocs"]))
