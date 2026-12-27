import { createHash } from "crypto";

// Ordre d'affichage des options d'un QCM (mélange déterministe, sauf temps verbaux) — identique côté enfant et côté parent
export function ordreOptions(it: any): string[] {
  if (it.competence === "V-TPS") return it.options;
  return [...it.options].sort((a, b) => createHash("sha1").update(it.id + a).digest("hex").localeCompare(createHash("sha1").update(it.id + b).digest("hex")));
}
export const LETTRES = "abcdefgh";

// Découpe d'une dictée en phrases (lecture audio)
export const phrasesDictee = (t: string): string[] => t.split(/(?<=[.!?…])\s+/).map(x => x.trim()).filter(Boolean);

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
        if (b.audio === true) return { ...base, mode: "mots", nbMots: b.items.length, consigne: "Prends ta feuille et ton crayon. Écoute chaque mot, puis écris-le." };
        return { ...base, mode: "ecoute", resume: `Écoute l'adulte et écris les ${b.items.length} mots, numérotés de 1 à ${b.items.length}.`, nb: b.items.length };
      case "P-DICT":
        if (b.audio === true) return { ...base, mode: "dictee", nbPhrases: phrasesDictee(b.texte).length, consigne: "Prends ta feuille et ton crayon. Écoute, puis écris ce que tu entends." };
        return { ...base, mode: "ecoute", resume: `Écoute la dictée et écris-la sur ta feuille (environ ${b.lignes ?? 8} lignes).` };
      case "P-REEC":
        return { ...base, mode: "phrases", phrases: b.phrases.map((p: any) => ({ id: p.id, consigne: String(p.consigne).replace(/\s*:[^:]*(…|\.\.\.)\s*$/, ""), enonce: p.enonce })) };
      case "C-TAB":
        if (b.items.some((it: any) => it.groupe)) { // série complète d'un verbe, de je à ils : un écran par verbe
          const g: any[] = [];
          b.items.forEach((it: any) => {
            let x = g.find(y => y.verbe === it.verbe && y.temps === it.temps);
            if (!x) { x = { id: it.id, verbe: it.verbe, temps: it.temps, personnes: [] }; g.push(x); }
            x.personnes.push(it.personne === "je" && /^[aeéèêiouh]/i.test(it.reponses[0]) ? "j’" : it.personne);
          });
          return { ...base, mode: "tab6", lignes: g };
        }
        return { ...base, mode: "tab", lignes: b.items.map((it: any) => ({ id: it.id, verbe: it.verbe, temps: it.temps, personne: it.personne === "je" && /^[aeéèêiouh]/i.test(it.reponses[0]) ? "j’" : it.personne })) };
      case "C-TROU":
        return { ...base, consigne: String(base.consigne ?? "").replace("le mot demandé", "le mot à l’autre genre"), mode: "trou", lignes: b.items.map((it: any) => ({ id: it.id, enonce: sansIndice(it, String(b.consigne ?? "")) })) };
      case "R-ID":
      case "R-ERR": // une phrase avec un mot mal écrit : l’enfant écrit le mot corrigé
        return { ...base, mode: "texte", lignes: b.items.map((it: any) => ({ id: it.id, enonce: it.enonce })) };
      case "R-QCM":
        return { ...base, mode: "qcm", lignes: b.items.map((it: any) => ({ id: it.id, enonce: it.enonce, options: ordreOptions(it) })) };
      default:
        return { ...base, mode: "texte", lignes: b.items.map((it: any) => ({ id: it.id, enonce: it.enonce ?? "" })) };
    }
  });
  return { semaine: sem.semaine ?? sem.quinzaine, titre: sem.titre, jour: j.jour, nbJours: sem.jours.length, titreJour: j.titre, objectif: j.objectif ?? j.titre, blocs };
}

// aucun indice sous l’exercice : le verbe à conjuguer (indispensable pour répondre) passe dans la phrase,
// et une transformation n’est écrite que si la consigne de l’activité ne la dit pas déjà
function sansIndice(it: any, consigne: string): string {
  const e = String(it.enonce ?? ""), a = String(it.aide ?? "");
  if (/^(s’|se )?[a-zàâçéèêëîïôûù]+(er|ir|re|oir)$/i.test(a)) return e.replace(/___|\{\}/, m => `${m} (${a})`);
  if (/^au (féminin|masculin|pluriel|singulier)$/i.test(a) && !/mot demandé|au (singulier|pluriel)/i.test(consigne)) return `${e} (${a})`;
  return e;
}

const totalBloc = (b: any) => (b.mode === "phrases" ? b.phrases.length : b.mode === "ecoute" ? 1 : b.mode === "dictee" || b.mode === "mots" ? 1 : b.lignes.length);

// Activités (parties) d'un jour avec leur nombre d'écrans
export function blocsJour(sem: any, n: number): { id: string; titre: string; total: number }[] {
  return vueEnfant(sem, n).blocs.map((b: any) => ({ id: b.id, titre: b.titre, total: totalBloc(b) }));
}
export const nbEtapes = (sem: any, n: number) => blocsJour(sem, n).reduce((a, b) => a + b.total, 0);

// Progression enregistrée pour un jour : écrans terminés par activité
export function etatJour(p: any, blocs: { id: string; total: number }[]) {
  const total = blocs.reduce((a, b) => a + b.total, 0);
  const tout = p ? typeof p === "string" || !!p.fin : false;
  const par: Record<string, number> = {};
  blocs.forEach(b => { par[b.id] = tout ? b.total : Math.min(p?.blocs?.[b.id] ?? 0, b.total); });
  const fait = Object.values(par).reduce((a, x) => a + x, 0);
  return { par, fait, total, fin: !!tout || (total > 0 && fait === total) };
}
