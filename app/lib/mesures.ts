import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { getSemaine } from "./content";
import { idsSemaines } from "./rangs";
import { get } from "./store";

// Toutes les réponses corrigées, de toutes les semaines, rattachées à l'arbre de notation (taxonomie.json).
export type Mesure = { semaine: string; debut: string; jour: number; id: string; noeud: string | null; competence: string; juste: boolean; enonce: string; attendu: string; ecrit: string | null; cle: string; format: string; type: string; verbe: string | null; personne: string | null; aide: string | null };
export type Noeud = { id: string; parent: string | null; nom: string; aide?: string; competences?: string[] };

const lire = (f: string) => JSON.parse(readFileSync(join(process.cwd(), "data", f), "utf8"));
export const taxonomie = (): Noeud[] => lire("taxonomie.json").noeuds;
export const libelles = (): Record<string, string> => Object.fromEntries(Object.entries<any>(lire("competences.json").competences).map(([k, v]) => [k, v.libelle]));

const TEMPS: Record<string, string> = { present: "présent", imparfait: "imparfait", futur: "futur", passe_compose: "passé composé", conditionnel: "conditionnel", imperatif: "impératif" };

function contexte(b: any, it: any): { enonce: string; attendu: string } {
  const attendu = String(it.reponses?.[0] ?? it.cible ?? "");
  if (it.enonce) return { enonce: it.enonce, attendu };
  if (b.type === "C-TAB") return { enonce: `${it.personne} ${it.verbe} (${TEMPS[it.temps] ?? it.temps})`, attendu };
  if (it.phrase && b.phrases) { const p = b.phrases.find((x: any) => x.id === it.phrase); if (p) return { enonce: `${p.consigne} : ${p.enonce}`, attendu: it.cible ?? attendu }; }
  if (b.type === "P-DICT" && b.texte) {
    const ph = (b.texte as string).split(/(?<=[.!?…])\s+/).find(s => s.toLowerCase().includes(String(it.cible).toLowerCase()));
    if (ph) return { enonce: "Dictée : " + ph, attendu };
  }
  return { enonce: b.titre ?? "", attendu };
}

export async function mesures(): Promise<Mesure[]> {
  const taxo = taxonomie();
  const parDefaut: Record<string, string> = {}; taxo.forEach(n => (n.competences ?? []).forEach(c => (parDefaut[c] = n.id)));
  const out: Mesure[] = [];
  for (const id of await idsSemaines()) {
    const res: any = await get("res:" + id);
    if (!res?.items) continue;
    const sem = await getSemaine(id);
    const fn = join("semaines", id + ".noeuds.json");
    const noeuds = existsSync(join(process.cwd(), "data", fn)) ? lire(fn) : {};
    for (const j of sem.jours) for (const b of j.blocs) for (const it of b.items) {
      const etat = res.items[it.id]?.etat;
      if (etat !== "juste" && etat !== "faux") continue;
      const c = contexte(b, it);
      out.push({ semaine: id, debut: sem.date_debut, jour: j.jour, id: it.id, noeud: noeuds[it.id] ?? it.noeud ?? parDefaut[it.competence] ?? null, competence: it.competence, juste: etat === "juste", enonce: c.enonce, attendu: c.attendu, ecrit: res.items[it.id]?.ecrit || null, cle: it.competence + "|" + (it.cible ?? c.attendu), format: it.format, type: b.type, verbe: it.verbe ?? null, personne: it.personne ?? null, aide: it.aide ?? null });
    }
    // mots libres : erreurs sur des mots non ciblés, rangées sous « Mots d une dictée ou d une réécriture »
    for (const [k, r] of Object.entries<any>(res.items)) {
      const m = /^L:(\d+):([^:]+):/.exec(k);
      if (!m || r.etat !== "faux") continue;
      const j = sem.jours.find((x: any) => x.jour === Number(m[1])), b = j?.blocs.find((x: any) => x.id === m[2]);
      if (!j || !b) continue;
      const noeud = taxo.some(n => n.id === "L.DICT") ? "L.DICT" : null; // un mot quelconque n a pas de compétence visée : nœud dédié sous Mots à connaître
      const comp = "L-USU";
      out.push({ semaine: id, debut: sem.date_debut, jour: j.jour, id: k, noeud, competence: comp, juste: false, enonce: r.ctx ? "Dictée : " + r.ctx : (b.titre ?? ""), attendu: r.mot ?? "", ecrit: r.ecrit || null, cle: comp + "|" + (r.mot ?? k), format: "P", type: b.type, verbe: null, personne: null, aide: null });
    }
  }
  return out;
}

export const ancetres = (taxo: Noeud[], id: string): string[] => { const m = new Map(taxo.map(n => [n.id, n])); const r: string[] = []; for (let k: string | null = id; k; k = m.get(k)?.parent ?? null) r.unshift(k); return r; };
