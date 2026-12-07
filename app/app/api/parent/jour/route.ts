import { NextResponse } from "next/server";
import { estParent } from "@/lib/auth";
import { getSemaine, idSemaine } from "@/lib/content";
import { get } from "@/lib/store";
import { ordreOptions, LETTRES } from "@/lib/enfant";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

export const dynamic = "force-dynamic";
// Vue PARENT (protégée) : contenu complet avec réponses + résultats saisis
export async function GET() {
  if (!(await estParent())) return NextResponse.json({ erreur: "code requis" }, { status: 401 });
  const sem = await getSemaine();
  const res = (await get("res:" + idSemaine(sem))) ?? { items: {}, jours: {}, blocs: {} };
  const brut: any = (await get("enf:" + idSemaine(sem))) ?? {};
  const enf: any = {}; Object.entries(brut).forEach(([n, v]: any) => { if (typeof v === "string" || v?.fin) enf[n] = true; });
  const jours = sem.jours.map((j: any) => ({
    ...j,
    blocs: j.blocs.map((b: any) => ({
      ...b,
      items: b.items.map((it: any) => it.type === "R-QCM" ? { ...it, lettre: LETTRES[ordreOptions(it).indexOf(it.reponses[0])] } : it),
    })),
  }));
  const lire = (f: string) => JSON.parse(readFileSync(join(process.cwd(), "data", f), "utf8"));
  const comps = lire("competences.json"), taxo = lire("taxonomie.json").noeuds, perimetre = lire("perimetre.json");
  const fn = join("semaines", idSemaine(sem) + ".noeuds.json");
  const noeuds = existsSync(join(process.cwd(), "data", fn)) ? lire(fn) : {};
  const analyse = (await get("analyse:" + idSemaine(sem))) ?? null;
  return NextResponse.json({ comps, taxo, perimetre, noeuds, analyse, semaine: { id: idSemaine(sem), titre: sem.titre, type: sem.type, date_debut: sem.date_debut, jours }, res, enf });
}
