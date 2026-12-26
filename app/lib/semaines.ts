import { historique, type Bilan } from "./historique";
import { court, etat, notees, pct, rangeeur, RANGEES } from "./tableau";
import { libelles, mesures, type Mesure } from "./mesures";
import type { Cellule } from "@/app/suivi/Grille";

export const nomSemaine = (s: { id: string; debut: string }) => (s.id === "Q00" ? "Test" : court(s.debut));
export const fautes = (m: Mesure[]) => [...new Set(notees(m).filter(x => !x.juste).map(x => x.attendu))];

export const erreurs = (m: Mesure[]) => (m.length ? 100 - pct(m)! : 0);
// compétences précises (referentiel), de la plus ratée à la moins ratée
export function parCompetence(m: Mesure[]) {
  const noms = libelles(), x = notees(m);
  return [...new Set(x.map(v => v.competence))].map(c => { const y = x.filter(v => v.competence === c); return { c, nom: noms[c] ?? c, n: y.length, faux: y.filter(v => !v.juste).length, m: y }; })
    .sort((a, b) => b.faux / b.n - a.faux / a.n || b.faux - a.faux);
}

export const libelleCompetences = () => libelles();

export async function donnees() {
  const { semaines } = await historique();
  const tout = await mesures();
  const rangee = rangeeur();
  const lignes = RANGEES.map(r => ({ ...r, m: tout.filter(m => rangee(m.noeud) === r.id && !m.id.startsWith("L:")) }));
  return { semaines, tout, lignes };
}

export function cellule(m: Mesure[], s: Bilan, libres: Mesure[] = []): Cellule | null {
  const x = notees(m).filter(v => v.semaine === s.id);
  if (!x.length) return null;
  return {
    p: pct(x)!, etat: etat(x).etat, ok: x.filter(v => v.juste).length, n: x.length,
    competences: parCompetence(x).filter(c => c.faux).slice(0, 5).map(({ nom, faux, n }) => ({ nom, faux, n })),
    rates: fautes(x).slice(0, 12),
    aussi: [...new Set(libres.filter(v => v.semaine === s.id).map(v => v.attendu))],
    lien: `/suivi/semaine/${s.id}`,
  };
}
