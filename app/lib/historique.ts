import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { courantId, getSemaine } from "./content";
import { blocsJour, etatJour } from "./enfant";
import { idsSemaines } from "./rangs";
import { get } from "./store";

// Historique de toutes les semaines, recalculé à partir de ce qui est enregistré (rien n'est effacé au changement de semaine).
export type Score = { j: number; n: number };
export type Jour = { jour: number; nom: string; etat: "fini" | "commence" | "rien"; score: Score };
export type Bilan = { id: string; titre: string; debut: string; courante: boolean; jours: Jour[]; score: Score; branches: Record<string, Score>; resume: string | null };

const lire = (f: string) => JSON.parse(readFileSync(join(process.cwd(), "data", f), "utf8"));
const NOMS = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"];

export async function historique(): Promise<{ semaines: Bilan[]; branches: { id: string; nom: string }[] }> {
  const taxo: any[] = lire("taxonomie.json").noeuds;
  const pere: Record<string, string | null> = {}; taxo.forEach(n => (pere[n.id] = n.parent));
  const parDefaut: Record<string, string> = {}; taxo.forEach(n => (n.competences ?? []).forEach((c: string) => (parDefaut[c] = n.id)));
  const racine = (id: string) => { let k = id; while (pere[k]) k = pere[k]!; return k; };
  const courante = await courantId();

  const semaines: Bilan[] = [];
  for (const id of await idsSemaines()) {
    const res: any = await get("res:" + id), enf: any = await get("enf:" + id);
    if (!res && !enf && id !== courante) continue; // semaine jamais utilisée
    const sem = await getSemaine(id);
    const fn = join("semaines", id + ".noeuds.json");
    const noeuds = existsSync(join(process.cwd(), "data", fn)) ? lire(fn) : {};
    const score: Score = { j: 0, n: 0 }, branches: Record<string, Score> = {};
    const jours: Jour[] = sem.jours.map((j: any) => {
      const s: Score = { j: 0, n: 0 };
      j.blocs.forEach((b: any) => b.items.forEach((it: any) => {
        const etat = res?.items?.[it.id]?.etat;
        if (etat !== "juste" && etat !== "faux") return;
        const f = noeuds[it.id] ?? it.noeud ?? parDefaut[it.competence];
        const cibles = [s, score, ...(f ? [(branches[racine(f)] ||= { j: 0, n: 0 })] : [])];
        cibles.forEach(c => { c.n++; if (etat === "juste") c.j++; });
      }));
      const e = etatJour(enf?.[j.jour], blocsJour(sem, j.jour));
      const fini = e.fin || !!res?.jours?.[j.jour]?.faite;
      const date = new Date(Date.parse(sem.date_debut) + (j.jour - 1) * 86400000);
      return { jour: j.jour, nom: NOMS[date.getUTCDay()], etat: fini ? "fini" : e.fait > 0 || s.n > 0 ? "commence" : "rien", score: s };
    });
    const analyse: any = await get("analyse:" + id);
    semaines.push({ id, titre: sem.titre, debut: sem.date_debut, courante: id === courante, jours, score, branches, resume: analyse?.resume ?? null });
  }
  semaines.sort((a, b) => a.debut.localeCompare(b.debut));
  return { semaines, branches: taxo.filter(n => !n.parent).map(n => ({ id: n.id, nom: n.nom })) };
}
