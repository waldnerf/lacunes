import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from conjugueur import conjugue, forme, participe


class TestConjugueur(unittest.TestCase):
    def test_present_er(self):
        self.assertEqual(conjugue("jouer", "present"), ["joue", "joues", "joue", "jouons", "jouez", "jouent"])
        self.assertEqual(forme("manger", "present", "nous"), "mangeons")
        self.assertEqual(forme("commencer", "present", "nous"), "commençons")
        self.assertEqual(forme("lancer", "present", "ils"), "lancent")

    def test_imparfait(self):
        self.assertEqual(forme("manger", "imparfait", "nous"), "mangions")
        self.assertEqual(forme("manger", "imparfait", "je"), "mangeais")
        self.assertEqual(forme("commencer", "imparfait", "il"), "commençait")
        self.assertEqual(forme("être", "imparfait", "vous"), "étiez")
        self.assertEqual(forme("avoir", "imparfait", "ils"), "avaient")
        self.assertEqual(forme("aller", "imparfait", "tu"), "allais")
        self.assertEqual(forme("finir", "imparfait", "ils"), "finissaient")

    def test_futur_cond(self):
        self.assertEqual(forme("jouer", "futur", "ils"), "joueront")
        self.assertEqual(forme("aller", "futur", "nous"), "irons")
        self.assertEqual(forme("être", "conditionnel", "je"), "serais")

    def test_composes(self):
        self.assertEqual(forme("manger", "passe_compose", "je"), "ai mangé")
        self.assertEqual(forme("être", "passe_compose", "nous"), "avons été")
        self.assertEqual(forme("avoir", "passe_compose", "ils"), "ont eu")
        self.assertEqual(forme("aller", "passe_compose", "il"), "est allé")
        self.assertEqual(forme("nager", "futur_proche", "tu"), "vas nager")
        self.assertEqual(participe("finir"), "fini")

    def test_imperatif(self):
        self.assertEqual(conjugue("chanter", "imperatif")[1], "chante")
        self.assertEqual(conjugue("aller", "imperatif")[1], "va")
        self.assertEqual(conjugue("finir", "imperatif")[3], "finissons")

    def test_passe_simple(self):
        self.assertEqual(forme("chanter", "passe_simple", "il"), "chanta")
        self.assertEqual(forme("manger", "passe_simple", "il"), "mangea")
        self.assertEqual(forme("finir", "passe_simple", "ils"), "finirent")


if __name__ == "__main__":
    unittest.main()
