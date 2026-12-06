import { createHash } from "crypto";

// Ordre d'affichage des options d'un QCM (mélange déterministe, sauf temps verbaux) — identique côté enfant et côté parent
export function ordreOptions(it: any): string[] {
  if (it.competence === "V-TPS") return it.options;
  return [...it.options].sort((a, b) => createHash("sha1").update(it.id + a).digest("hex").localeCompare(createHash("sha1").update(it.id + b).digest("hex")));
}
export const LETTRES = "abcdefgh";

const CONSIGNE_ENFANT: Record<string, string> = {
  "R-QCM": "Écris sur ta feuille la lettre de la bonne réponse.",
  "R-ID": "Recopie sur ta feuille le verbe conjugué de chaque phrase.",
};

// Vue ENFANT : consignes et énoncés uniquement. Aucune réponse, aucun texte de dictée, aucun mot cible.
export function vueEnfant(sem: any, n: number) {
  const j = sem.jours.find((x: any) => x.jour === n) ?? sem.jours[0];
  const blocs = j.blocs.map((b: any, i: number) => {
    const base = { id: b.id, num: i + 1, titre: b.titre, type: b.type, consigne: CONSIGNE_ENFANT[b.type] ?? b.consigne };
    switch (b.type) {
      case "PHONO":
        return { ...base, mode: "ecoute", resume: `Écoute l'adulte et écris les ${b.items.length} mots, numérotés de 1 à ${b.items.length}.`, nb: b.items.length };
      case "P-DICT":
        return { ...base, mode: "ecoute", resume: `Écoute la dictée et écris-la sur ta feuille (environ ${b.lignes ?? 8} lignes).` };
      case "P-REEC":
        return { ...base, mode: "phrases", phrases: b.phrases.map((p: any) => ({ id: p.id, consigne: p.consigne, enonce: p.enonce })) };
      case "C-TAB":
        return { ...base, mode: "tab", lignes: b.items.map((it: any) => ({ id: it.id, verbe: it.verbe, temps: it.temps, personne: it.personne === "je" && /^[aeéèêiouh]/i.test(it.reponses[0]) ? "j’" : it.personne })) };
      case "C-TROU":
        return { ...base, mode: "trou", lignes: b.items.map((it: any) => ({ id: it.id, enonce: it.enonce, aide: it.aide ?? null })) };
      case "R-ID":
        return { ...base, mode: "texte", lignes: b.items.map((it: any) => ({ id: it.id, enonce: it.enonce })) };
      case "R-QCM":
        return { ...base, mode: "qcm", lignes: b.items.map((it: any) => ({ id: it.id, enonce: it.enonce, options: ordreOptions(it) })) };
      default:
        return { ...base, mode: "texte", lignes: b.items.map((it: any) => ({ id: it.id, enonce: it.enonce ?? "" })) };
    }
  });
  return { semaine: sem.semaine ?? sem.quinzaine, titre: sem.titre, jour: j.jour, nbJours: sem.jours.length, titreJour: j.titre, blocs };
}

// Nombre d'écrans (un exercice = un écran) d'un jour, identique au découpage de la vue enfant
export function nbEtapes(sem: any, n: number): number {
  const v = vueEnfant(sem, n);
  return v.blocs.reduce((a: number, b: any) => a + (b.mode === "phrases" ? b.phrases.length : b.mode === "ecoute" ? 1 : b.lignes.length), 0);
}
// Progression enregistrée pour un jour : { fait: écrans terminés, fin: jour terminé }
export function etatJour(p: any, total: number) {
  if (!p) return { fait: 0, fin: false };
  if (typeof p === "string") return { fait: total, fin: true }; // ancien format
  return p.fin ? { fait: total, fin: true } : { fait: Math.min(p.fait ?? 0, total), fin: false };
}
