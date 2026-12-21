import { promises as fs } from "fs";
import path from "path";
import { courantId } from "./content";
import { get } from "./store";

// Rangs de rapaces, du premier au dernier. Seuil = nombre d'exercices réussis, toutes semaines confondues (on ne redescend jamais).
export const RANGS = [
  { id: "faucon", nom: "Faucon", seuil: 0 },
  { id: "aigle", nom: "Aigle", seuil: 300 },
  { id: "chouette", nom: "Chouette", seuil: 800 },
  { id: "balbuzard", nom: "Balbuzard", seuil: 1500 },
  { id: "condor", nom: "Condor", seuil: 2500 },
];

export async function reussites(): Promise<number> {
  const fichiers = (await fs.readdir(path.join(process.cwd(), "data", "semaines"))).filter(f => /^[^.]+\.json$/.test(f)).map(f => f.slice(0, -5));
  const ids = new Set([...fichiers, ...((await get<string[]>("semaines")) ?? []), await courantId()]);
  let n = 0;
  for (const id of ids) {
    const res: any = await get("res:" + id);
    n += Object.values(res?.items ?? {}).filter((r: any) => r.etat === "juste").length;
  }
  return n;
}

export function rang(points: number) {
  const i = RANGS.reduce((a, r, k) => (points >= r.seuil ? k : a), 0);
  return { i, actuel: RANGS[i], suivant: RANGS[i + 1] ?? null };
}
