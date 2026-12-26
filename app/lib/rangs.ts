import { promises as fs } from "fs";
import path from "path";
import { courantId, getSemaine } from "./content";
import { get } from "./store";

// Rangs de rapaces, attribués sur le score de la dernière semaine terminée. Seuil = % de réussite.
export const RANGS = [
  { id: "faucon", nom: "Faucon", seuil: 0 },
  { id: "aigle", nom: "Aigle", seuil: 60 },
  { id: "chouette", nom: "Chouette", seuil: 70 },
  { id: "balbuzard", nom: "Balbuzard", seuil: 80 },
  { id: "condor", nom: "Condor", seuil: 90 },
];

export function rang(score: number | null) {
  let i = 0;
  RANGS.forEach((x, k) => { if ((score ?? 0) >= x.seuil) i = k; });
  return { i, actuel: RANGS[i], suivant: RANGS[i + 1] ?? null };
}

export async function idsSemaines(): Promise<string[]> {
  const fichiers = (await fs.readdir(path.join(process.cwd(), "data", "semaines"))).filter(f => /^[^.]+\.json$/.test(f)).map(f => f.slice(0, -5));
  return [...new Set([...fichiers, ...((await get<string[]>("semaines")) ?? []), await courantId()])];
}

// Quinzaines de 14 jours, à partir du début de la première semaine d'exercices. L'oiseau est remis en jeu à chacune.
// Le test de départ (Q00) ne compte pas : tout le monde commence Faucon.
export type Quinzaine = { debut: number; fin: number; reste: number; ok: number; n: number; p: number | null };

export async function quinzaine(): Promise<Quinzaine> {
  const JOUR = 86400000;
  const auj = Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date()));
  const semaines: { debut: number; res: any; sem: any }[] = [];
  for (const id of await idsSemaines()) {
    if (id === "Q00") continue;
    const sem = await getSemaine(id);
    semaines.push({ debut: Date.parse(sem.date_debut), sem, res: await get("res:" + id) });
  }
  const origine = Math.min(...semaines.map(s => s.debut), auj);
  const debut = origine + Math.floor((auj - origine) / (14 * JOUR)) * 14 * JOUR, fin = debut + 14 * JOUR;
  let ok = 0, n = 0;
  for (const s of semaines) for (const j of s.sem.jours) {
    const date = s.debut + (j.jour - 1) * JOUR;
    if (date < debut || date >= fin) continue;
    for (const b of j.blocs) for (const it of b.items) {
      const etat = s.res?.items?.[it.id]?.etat;
      if (etat !== "juste" && etat !== "faux") continue;
      n++; if (etat === "juste") ok++;
    }
  }
  return { debut, fin, reste: Math.round((fin - auj) / JOUR), ok, n, p: n ? Math.round((100 * ok) / n) : null };
}
