import rangees from "@/data/rangees.json";
import { mesures, taxonomie, type Mesure } from "./mesures";

// Cadre fixe du tableau de bord : les lignes ne changent pas d'une semaine à l'autre.
export type Rangee = { id: string; nom: string; groupe: string; noeuds: string[]; retenir: string };
export const GROUPES = ["Conjugaison", "Accords", "Homophones", "Orthographe"];
export const RANGEES: Rangee[] = rangees;
export const FORMATS = [["R", "Reconnaître"], ["C", "Appliquer"], ["P", "Écrire"]] as const;
export const TYPES: Record<string, string> = { "C-TAB": "Séries", "C-TROU": "Phrases à trous", "R-QCM": "QCM", "R-ID": "Repérer", "P-REEC": "Réécriture", "P-DICT": "Dictée de phrases", PHONO: "Dictée de mots" };

export type Etat = "bon" | "moyen" | "faible" | "peu" | "vide";
export const NOMS_ETAT: Record<Etat, string> = { bon: "acquis", moyen: "en cours", faible: "à travailler", peu: "pas assez vu", vide: "non évalué" };
export type Point = { date: string; p: number; n: number };

// les mots ratés hors cibles n'ont pas de « réussite » correspondante : listés dans les erreurs, pas dans les pourcentages
const notee = (m: Mesure) => !m.id.startsWith("L:");
export const notees = (m: Mesure[]) => m.filter(notee);
export const pct = (m: Mesure[]) => (m.length ? Math.round((100 * m.filter(x => x.juste).length) / m.length) : null);
export const dateDe = (m: Mesure) => new Date(Date.parse(m.debut) + (m.jour - 1) * 86400000).toISOString().slice(0, 10);
export const court = (d: string) => new Intl.DateTimeFormat("fr-BE", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(d));

// état sur les 30 réponses les plus récentes, pour que les vieilles erreurs s'effacent
export function etat(m: Mesure[]): { etat: Etat; p: number | null; n: number } {
  const r = [...notees(m)].sort((a, b) => dateDe(a).localeCompare(dateDe(b))).slice(-30), p = pct(r);
  return { n: r.length, p, etat: p === null ? "vide" : r.length < 5 ? "peu" : p >= 85 ? "bon" : p >= 60 ? "moyen" : "faible" };
}
export function serie(m: Mesure[], jours: string[]): (Point | null)[] {
  return jours.map(d => { const x = notees(m).filter(v => dateDe(v) === d); return x.length ? { date: d, p: pct(x)!, n: x.length } : null; });
}

export async function tableau() {
  const taxo = taxonomie(), pere = new Map(taxo.map(n => [n.id, n.parent]));
  const rangee = (noeud: string | null) => { for (let k = noeud; k; k = pere.get(k) ?? null) { const r = RANGEES.find(x => x.noeuds.includes(k!)); if (r) return r.id; } return null; };
  const tout = await mesures();
  const jours = [...new Set(tout.map(dateDe))].sort().slice(-14);
  const lignes = RANGEES.map(r => ({ ...r, m: tout.filter(m => rangee(m.noeud) === r.id) }));
  return { tout, jours, lignes, taxo };
}

// évolution : dernière semaine contre la précédente ; tant qu'il n'y en a qu'une, les 2 derniers jours contre les précédents
export function evolution(m: Mesure[], tout: Mesure[]): number | null {
  const semaines = [...new Set(tout.map(x => x.debut))].sort();
  const jours = [...new Set(tout.map(dateDe))].sort();
  const recent = (x: Mesure) => (semaines.length > 1 ? x.debut === semaines[semaines.length - 1] : jours.slice(-2).includes(dateDe(x)));
  const avant = (x: Mesure) => (semaines.length > 1 ? x.debut === semaines[semaines.length - 2] : !jours.slice(-2).includes(dateDe(x)));
  const a = notees(m).filter(recent), b = notees(m).filter(avant);
  return a.length >= 3 && b.length >= 3 ? pct(a)! - pct(b)! : null;
}

const PERSONNES = ["je", "tu", "il", "nous", "vous", "ils"];
export { PERSONNES };
// verbe et personne d'une réponse de conjugaison, quel que soit le type d'exercice (dictées exclues)
export function verbePersonne(m: Mesure, formes: Map<string, string>): { verbe: string; personne: string } | null {
  if (m.type === "P-DICT" || m.type === "P-REEC") return null;
  const forme = m.attendu.toLowerCase();
  const verbe = m.verbe ?? (m.aide && /^(s’|s'|se )?[a-zàâçéèêëîïôûù]+(er|ir|re)$/i.test(m.aide) ? m.aide : formes.get(forme));
  if (!verbe) return null;
  const p = m.personne?.toLowerCase();
  if (p) return { verbe, personne: /^(il|elle|on)$/.test(p) ? "il" : /^(ils|elles)$/.test(p) ? "ils" : /^j/.test(p) ? "je" : p };
  const debut = m.enonce.toLowerCase();
  const personne = /^(je |j’|j')/.test(debut) ? "je" : /^tu /.test(debut) ? "tu" : /ons$/.test(forme) && forme !== "vont" ? "nous" : /ez$/.test(forme) ? "vous" : /(nt)$/.test(forme) ? "ils" : "il";
  return { verbe, personne };
}
