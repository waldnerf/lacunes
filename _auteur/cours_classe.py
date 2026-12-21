"""Transcrit les fiches « Je retiens / Rappelle-toi » vues en classe (photos du cahier, 2026-12-21)
vers referentiel/cours-classe.json. Source = photos fournies par le parent ; rien n'est inventé."""
import json, os
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def fiche(code, titre, page, couleur, regle, exemples=None, **kw):
    d = {"code": code, "titre": titre, "page_cahier": page, "couleur": couleur, "regle": regle}
    if exemples: d["exemples"] = exemples
    d.update(kw); return d

CONJ = [
 fiche("E6", "Le présent de l'indicatif : règles générales", "CM p101", "vert", [
   "Le présent indique un fait qui a lieu maintenant, au moment où on parle. Il peut aussi indiquer ce qui est toujours vrai.",
   "Terminaisons du 1er groupe (-er) : -e, -es, -e, -ons, -ez, -ent.",
   "Terminaisons du 2e groupe (-ir, type finir) : -is, -is, -it, -issons, -issez, -issent.",
   "Terminaisons du 3e groupe : -s, -s, -t, -ons, -ez, -ent."],
   {"vrai_toujours": ["Je lis ma grammaire.", "La Terre est ronde."],
    "1er groupe (aimer)": ["j'aime", "tu aimes", "il/elle aime", "nous aimons", "vous aimez", "ils/elles aiment"],
    "2e groupe (choisir)": ["je choisis", "tu choisis", "il/elle choisit", "nous choisissons", "vous choisissez", "ils/elles choisissent"],
    "3e groupe (courir)": ["je cours", "tu cours", "il/elle court", "nous courons", "vous courez", "ils/elles courent"]},
   notes="Photo : 2e groupe écrit « choisir ». Une marque verte (« 2 ») est visible dans la marge, sans lien avec le texte.",
   noeuds=["V.PRES.ER", "V.PRES.IR"]),
 fiche("E7", "Le présent de l'indicatif : verbes en -cer et -ger", "CM p101", "vert", [
   "Les verbes en -cer prennent une cédille devant « a », « o » et « u » pour garder le son [s].",
   "Les verbes en -ger prennent un « e » muet après le « g » devant « a » et « o » pour conserver le son [j]."],
   {"-cer": ["nous déplaçons le banc"], "-ger": ["nous mangeons"]},
   notes="Le numéro de la fiche est coupé sur la photo : E7 déduit de l'ordre (E6, E8).",
   noeuds=["V.PRES.CG"]),
 fiche("E8", "Le présent de l'indicatif : verbes en -dre", "CM p101", "orange", [
   "Au singulier, les verbes en -dre gardent le « d » de l'infinitif aux trois personnes.",
   "Au pluriel, les verbes en -dre se conjuguent comme le verbe apprendre ou comme le verbe répondre.",
   "Comme apprendre : on perd le « d » et on double le « n » à la 3e personne du pluriel pour former le son [èn].",
   "Comme répondre : on garde le « d » à toutes les personnes."],
   {"singulier": ["je prends", "tu comprends", "elle entend"],
    "apprendre (pluriel)": ["nous apprenons", "vous apprenez", "ils apprennent"],
    "répondre (pluriel)": ["nous répondons", "vous répondez", "elles répondent"]},
   noeuds=["V.PRES.DRE"]),
 fiche("E9", "Le présent de l'indicatif : verbes en -yer", "CM p101", "vert", [
   "Les verbes en -yer changent leur « y » de l'infinitif en « i », SAUF à la 1re et à la 2e personne du pluriel."],
   {"appuyer": ["j'appuie", "tu appuies", "elle appuie", "nous appuyons", "vous appuyez", "ils appuient"]},
   noeuds=["V.PRES.YER"]),
 fiche("E10", "Le présent de l'indicatif : verbes avec è/é (e_er, é_er)", "CM p101", "vert", [
   "Les verbes en -e_er (ex. lever, acheter) et -é_er (ex. céder) changent leur « e » / « é » du radical en « è » aux personnes du singulier et à la 3e personne du pluriel. Cela s'entend en conjuguant le verbe à voix haute.",
   "Exceptions : les verbes jeter, appeler et leurs jumeaux doublent le « t » / « l » derrière le « e » pour construire le son « è »."],
   {"lever": ["je lève", "tu lèves", "elle lève", "nous levons", "vous levez", "ils lèvent"],
    "jeter": ["je jette", "tu jettes", "elle jette", "nous jetons", "vous jetez", "ils jettent"]},
   noeuds=["V.PRES.INST"]),
 fiche("E11", "Le présent de l'indicatif : verbes pronominaux", "CM p102", "rouge", [
   "Un verbe pronominal est un verbe toujours précédé d'un pronom personnel conjoint de la même personne que le sujet. Ce pronom fait partie intégrante du verbe."],
   {"pronoms": ["je me", "tu te", "elle se", "nous nous", "vous vous", "ils se"], "se lever": ["je me lève"]},
   noeuds=["V.PRES.PRON"]),
 fiche("E12", "Le présent de l'indicatif : verbes irréguliers", "CM p116", "vert", [
   "Beaucoup de verbes du 3e groupe se conjuguent de manière très irrégulière. Cependant, certains se ressemblent : on dit qu'ils sont « jumeaux ».",
   "Dans le Bescherelle, tous les verbes ne sont pas conjugués : dans la première partie, on trouve les tableaux de conjugaison des verbes modèles uniquement ; la seconde partie, le répertoire, est la liste de tous les verbes de la langue française. À côté d'eux se trouve le numéro du tableau de leur jumeau (verbe modèle) pour aider à le conjuguer. Les verbes mis en évidence sont eux-mêmes modèles : on trouve donc directement leur conjugaison."],
   noeuds=["V.PRES.IRR"]),
]

GRAM = [
 fiche("G2", "Nom commun et nom propre", "CM p103", "bleu et vert", [
   "Un nom est une sorte de mot qui sert à nommer toutes sortes de réalités : des personnes, des animaux, des objets, des choses, des sentiments, des lieux…",
   "Le nom propre désigne une personne, un lieu, un animal, un cours d'eau… en particulier. Il est facile à trouver : il commence toujours par une majuscule.",
   "Le nom commun désigne une personne, un lieu, un animal, un cours d'eau… en général. Pour le trouver, je peux mettre « un » ou « une » devant lui."],
   {"noms": ["sœur", "Sophie", "chien", "Simba", "crayon", "chaise", "joie", "maison", "Paris"],
    "noms propres": ["Harry", "Bruxelles", "Simba", "Meuse"],
    "noms communs": ["un garçon", "une ville", "un animal", "un fleuve"]}, hors_perimetre_spec=True),
 fiche("G3", "Genre et nombre du nom", "CM p103", "orange", [
   "Tout nom a un genre : il est féminin (une…) ou masculin (un…).",
   "Tout nom a un nombre : il est singulier (un seul) ou pluriel (plusieurs).",
   "Souvent le déterminant placé devant le nom aide à déterminer le genre et le nombre."],
   {"genre": ["(une) l'institutrice", "(un) l'estomac"], "nombre": ["(un) le régime", "(plusieurs) les élèves"]},
   noeuds=["G.NB"]),
 fiche("G4", "Le groupe nominal", "CM p104", "—", [
   "Un groupe nominal (GN) est un groupe dont le mot principal est un nom.",
   "Il est souvent composé au minimum d'un déterminant et d'un nom.",
   "Je peux enrichir le groupe nominal (GN) à l'aide de mots qui complètent le nom.",
   "Pour éviter les répétitions et embellir un texte, je peux remplacer le GN par un nom, un autre groupe nominal ou un pronom."],
   {"minimum": ["une salle de classe", "un petit rôle"],
    "enrichir": ["la balle → la jolie balle → la jolie balle de ma sœur"],
    "remplacer": ["un chat = un magnifique félin = Félix = il"]}, hors_perimetre_spec=True),
 fiche("G6", "Les sortes de déterminants (1)", "CM p106", "—", [
   "Un déterminant est un petit mot qui accompagne le nom. Il s'accorde en genre et en nombre avec ce dernier.",
   "Il se place toujours devant le nom. Il est parfois séparé du nom par un adjectif.",
   "Les déterminants qui donnent un numéro, un chiffre précis sont appelés déterminants numéraux.",
   "Les déterminants qui renseignent uniquement sur le genre et le nombre du nom sont appelés déterminants articles. Il en existe de deux sortes : indéfinis (on parle de quelque chose en général) et définis (on parle de quelque chose de précis)."],
   {"déterminants": ["la balle (f.s.)", "les balles (f.p.)", "le ballon (m.s.)", "les ballons (m.p.)", "une belle voiture"],
    "numéraux": ["un", "deux", "trois", "quatre", "dix", "quinze", "cent", "mille"],
    "articles indéfinis": ["un", "une", "du", "des"],
    "articles définis": ["le", "la", "l'", "les", "au", "aux"]},
   noeuds=["G.GN"]),
 fiche("A2", "Phrase verbale / non verbale et simple / complexe", "CM p108", "rose et bleu", [
   "Une phrase qui a un verbe conjugué est une phrase verbale.",
   "Une phrase qui n'a pas de verbe conjugué est une phrase non verbale.",
   "Si une phrase verbale a un seul verbe conjugué, on l'appelle « phrase simple ».",
   "Si une phrase verbale a plusieurs verbes conjugués, on l'appelle « phrase complexe »."],
   {"verbale": ["Je vous souhaite une bonne journée."], "non verbale": ["Bonjour !", "Interdiction de courir."],
    "simple": ["Hier, j'ai mangé une pomme."], "complexe": ["Hier, j'ai mangé une pomme puis j'ai bu une limonade."]},
   notes="Le verbe conjugué est souligné dans les exemples du cahier (ai mangé, ai bu). Dans « j'ai mangé une pomme puis j'ai bu une limonade », il y a deux verbes conjugués : ai mangé et ai bu.",
   hors_perimetre_spec=True),
 fiche("A3", "Les formes de phrases (affirmative / négative)", "CM p109", "—", [
   "La forme affirmative ou positive dit « oui ».",
   "La forme négative dit « non » AVEC des mots de négation. Ils vont TOUJOURS par deux (ou trois).",
   "Les mots de négation dépendent de la phrase de base : X → ne/n'… pas, ne/n'… guère, ne/n'… point ; encore → ne/n'… plus ; déjà → ne/n'… pas encore / jamais ; souvent / parfois / toujours → ne/n'… jamais ; tout / quelque chose → ne/n'… rien ; … et … → ne/n'… ni… ni ; tout le monde / quelqu'un → ne/n'… personne.",
   "Les mots de négation se placent : de part et d'autre du verbe conjugué à un temps simple ; de part et d'autre de l'auxiliaire d'un verbe conjugué à un temps composé OU de part et d'autre de l'entièreté du verbe ; devant un verbe à l'infinitif.",
   "Attention : dans une phrase interrogative avec une inversion sujet-verbe, le pronom reste attaché au verbe."],
   {"affirmative": ["J'aime le poisson.", "Je déteste le chocolat."],
    "négative": ["Je n'aime pas le poisson.", "Je ne déteste ni le chocolat ni le lait.", "Je ne mange plus de poisson.",
                 "Je n'ai jamais mangé de poisson.", "Je n'ai vu personne.", "Ne pas manger de poisson.", "N'avez-vous pas vu le panneau ?"]},
   hors_perimetre_spec=True),
]

ORTHO = [
 fiche("O2", "« m » devant m / p / b", "CM p113", "orange", [
   "Dans les sons « in », « on », « en » et « an », le « n » devient « m » devant les lettres « m », « p » et « b »."],
   {"exemples": ["timbre", "nombre", "décembre", "jambe"], "exception": ["bonbon"]}, noeuds=["L.MBP"]),
 fiche("O3", "« er », « é », « ez »", "CM p113", "rose", [
   "Si je peux remplacer le verbe par un infinitif d'un autre groupe (-ir, -oir, -re), il s'agit d'un infinitif. J'écris « er ».",
   "Si je vois qu'il s'agit d'un verbe utilisé avec la 2e personne du pluriel (vous), j'écris « ez ».",
   "Si ce n'est pas un verbe utilisé avec la 2e personne du pluriel (vous) ET que je ne peux pas le remplacer par un autre infinitif, la terminaison sera « é »."],
   {"er": ["Ils veulent préparer un pain. (Ils veulent faire un pain.)"], "ez": ["Vous mangez à table."],
    "é": ["Il a préparé un pain. (✗ Il a faire un pain.)"]}, noeuds=["H.ER"]),
 fiche("O5", "Le féminin des noms et adjectifs", "CM p115 et p63", "—", [
   "En général, pour écrire un nom ou un adjectif féminin, on ajoute « e ».",
   "SAUF : A. les noms et adjectifs masculins terminés par « -e » ne changent pas ;",
   "B. en « -er » → « -ère » ;",
   "C. en « -eur / -eux » → « -euse » ;",
   "D. en « -teur » → « -trice » ;",
   "E. en « -on / -en / -el / -et » → « -nne / -lle / -tte » ;",
   "F. en « -f » → « -ve ».",
   "Il y a aussi des noms et adjectifs complètement différents au féminin (liste non exhaustive à la page suivante)."],
   {"général": ["un marchand matinal → une marchande matinale"], "A": ["un élève sage → une élève sage"],
    "B": ["un fermier léger → une fermière légère"], "C": ["un nageur sérieux → une nageuse sérieuse"],
    "D": ["un acteur protecteur → une actrice protectrice"],
    "E": ["un ancien champion → une ancienne championne", "un lion cruel → une lionne cruelle", "un patron muet → une patronne muette"],
    "F": ["un veuf actif → une veuve active"]},
   liste_page63=[
    ["un prince","une princesse"],["un dieu","une déesse"],["un maître","une maîtresse"],["un duc","une duchesse"],["un hôte","une hôtesse"],
    ["un comte","une comtesse"],["un poète","une poétesse"],["un âne","une ânesse"],["un tigre","une tigresse"],["un neveu","une nièce"],
    ["un homme","une femme"],["un monsieur","une (ma)dame"],["un oncle","une tante"],["un fils","une fille"],["un parrain","une marraine"],
    ["un roi","une reine"],["un empereur","une impératrice"],["un garçon","une fille"],["un copain","une copine"],["un verrat","une truie"],
    ["un cerf","une biche"],["un canard","une cane"],["un singe","une guenon"],["un sanglier","une laie"],["un étalon","une jument"],
    ["un bouc","une chèvre"],["un bélier","une brebis"],["un jars","une oie"],["un loup","une louve"],["un docteur","une doctoresse"],
    ["un jumeau","une jumelle"],["un diable","une diablesse"],
    ["sot","sotte"],["fou","folle"],["mou","molle"],["gentil","gentille"],["épais","épaisse"],["gros","grosse"],["bref","brève"],["beau","belle"],
    ["nouveau","nouvelle"],["doux","douce"],["roux","rousse"],["faux","fausse"],["frais","fraîche"],["vieux","vieille"],["malin","maligne"],
    ["favori","favorite"],["blanc","blanche"],["franc","franche"],["complet","complète"],["discret","discrète"],["secret","secrète"],
    ["inquiet","inquiète"],["extérieur","extérieure"],["intérieur","intérieure"],["supérieur","supérieure"],["majeur","majeure"],
    ["mineur","mineure"],["meilleur","meilleure"],["antérieur","antérieure"],["public","publique"]],
   notes="Liste de la page 63 : « moy » lu sur la photo pour « mou/molle » (probable coquille d'impression du cahier, à vérifier).",
   noeuds=["G.GR", "G.FEMX"]),
]

LIVRE = [
 fiche("L1", "Autour du livre", "CM p118", "—", [
   "L'auteur : personne qui a écrit l'ouvrage.",
   "L'illustrateur : personne qui a réalisé les illustrations.",
   "La maison d'édition (éditeur) : société qui assure la publication et la diffusion de l'ouvrage.",
   "La collection : série d'ouvrages. Sous-branchement de la maison d'édition.",
   "Le titre : nom de l'ouvrage.",
   "Le tome (volume) : un écrit qui est divisé en plusieurs ouvrages.",
   "Les chapitres : division d'un livre.",
   "La première de couverture : première « page » extérieure d'un livre. On y retrouve une illustration (qui donne envie de lire), le titre et l'auteur.",
   "La quatrième de couverture : dernière « page » extérieure d'un livre. On y retrouve un résumé apéritif.",
   "Le dos : partie extérieure du livre visible lorsque ce dernier est rangé. Il contient le titre, l'auteur et la maison d'édition.",
   "Le résumé apéritif : texte de présentation du livre. Il doit donner envie de lire l'ouvrage. Il reprend la situation initiale (Qui ? Quoi ? Quand ? Où ?) et l'élément perturbateur. Il est écrit au présent. Pour donner l'envie et introduire du suspens, on utilise des phrases courtes, des phrases exclamatives et des phrases interrogatives."],
   notes="Photo coupée à droite : fin de certaines phrases reconstituée (« publication et la diffusion de l'ouvrage », « on y retrouve un résumé », « il contient le titre, l'auteur… »). Schéma du livre non transcrit.",
   hors_perimetre_spec=True),
]

MOTS_OUTILS = {
 "Habitat et mobilier": ["une maison","un appartement","une ferme","une cuisine","une chambre","une cave","un grenier","une toilette",
   "une salle de bain","une salle à manger","un salon","un château","un fauteuil","une chaise","une table","un lit","un bureau","un banc",
   "une lampe","un radiateur","un tabouret","une armoire","un tableau","un évier"],
 "Lieux": ["un pays","la plage","la mer","la montagne","une ville","la campagne","la forêt","la prairie","le jardin","une rivière","un lac",
   "un étang","un village","un fleuve","un champ","un ruisseau"],
 "Personnes": ["un frère","une sœur","un garçon","une fille","un papa","une maman","un cousin","une cousine","un grand-père","une grand-mère",
   "un oncle","une tante","un monsieur","une madame / une dame","un élève","un copain / une copine","un professeur","une sorcière",
   "un ami / une amie","un policier / une policière","un fermier / une fermière","un danseur / une danseuse","un directeur","une directrice"],
 "Vêtements et accessoires": ["un pantalon","les lunettes","des chaussures","des chaussettes","un pull","un polo","une chemise","un t-shirt",
   "un chapeau","un manteau","une veste","une écharpe","un bonnet","des gants","des bottes","une culotte","un slip","un maillot","une robe",
   "une jupe","un short","une casquette","un collier","un bracelet"],
}

doc = {"version": "1.0", "date": "2026-12-21", "source": "Photos du cahier de classe envoyées par le parent (cours de la 1re moitié de la P4).",
       "avertissement": "Transcription fidèle des encadrés « Je retiens / Rappelle-toi ». Les exemples en écriture cursive sont lus sur photo : toute lecture douteuse est signalée dans « notes ».",
       "conjugaison": CONJ, "grammaire": GRAM, "orthographe": ORTHO, "lecture": LIVRE, "mots_outils": MOTS_OUTILS}
sortie = os.path.join(RACINE, "referentiel", "cours-classe.json")
json.dump(doc, open(sortie, "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(sortie, sum(len(doc[k]) for k in ("conjugaison","grammaire","orthographe","lecture")), "fiches")
