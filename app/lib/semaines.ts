import { historique, type Bilan } from "./historique";
import { court, etat, notees, pct, rangeeur, RANGEES, FORMATS } from "./tableau";
import { mesures, type Mesure } from "./mesures";
import type { Cellule } from "@/app/suivi/Grille";

export const nomSemaine = (s: { id: string; debut: string }) => (s.id === "Q00" ? "Test" : court(s.debut));
export const fautes = (m: Mesure[]) => [...new Set(notees(m).filter(x => !x.juste).map(x => x.attendu))];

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
    formats: FORMATS.map(([f, nom]) => { const y = x.filter(v => v.format === f); return { nom: nom as string, ok: y.filter(v => v.juste).length, n: y.length }; }).filter(f => f.n),
    rates: fautes(x).slice(0, 12),
    aussi: [...new Set(libres.filter(v => v.semaine === s.id).map(v => v.attendu))],
    lien: `/suivi/semaine/${s.id}`,
  };
}
