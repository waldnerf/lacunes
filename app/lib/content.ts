import { promises as fs } from "fs";
import path from "path";
import { get } from "./store";

export type Semaine = any;
export const idSemaine = (s: Semaine) => s.semaine ?? s.quinzaine;

export async function courantId(): Promise<string> { return (await get<string>("courant")) ?? "Q00"; }

export async function getSemaine(id?: string): Promise<Semaine> {
  const sid = id ?? (await courantId());
  const stockee = await get<Semaine>("semaine:" + sid);
  if (stockee) return stockee;
  const f = path.join(process.cwd(), "data", "semaines", sid + ".json");
  return JSON.parse(await fs.readFile(f, "utf8"));
}

// Jour « du jour » : calculé depuis la date de début (fuseau Europe/Paris), borné à 1..N
export function jourDuJour(s: Semaine): number {
  const auj = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const d = Math.round((Date.parse(auj) - Date.parse(s.date_debut)) / 86400000) + 1;
  return Math.min(Math.max(d, 1), s.jours.length);
}
