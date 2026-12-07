import { NextResponse } from "next/server";
import { estParent } from "@/lib/auth";
import { getSemaine, idSemaine } from "@/lib/content";
import { set } from "@/lib/store";

export const dynamic = "force-dynamic";
// Dépôt de l'analyse hebdomadaire produite par Claude (skill grade-learning-progress). Le calcul des scores reste sur le site.
export async function POST(req: Request) {
  if (!(await estParent())) return NextResponse.json({ erreur: "code requis" }, { status: 401 });
  const a = await req.json().catch(() => null);
  const E: string[] = [];
  if (!a || typeof a !== "object") E.push("JSON illisible");
  else {
    if (typeof a.resume !== "string" || !a.resume) E.push("resume manquant");
    if (a.noeuds && typeof a.noeuds !== "object") E.push("noeuds invalide");
    if (a.plan && typeof a.plan !== "object") E.push("plan invalide");
    if (JSON.stringify(a).length > 60000) E.push("fichier trop volumineux");
  }
  if (E.length) return NextResponse.json({ ok: false, erreurs: E }, { status: 400 });
  const sem = await getSemaine();
  await set("analyse:" + idSemaine(sem), a);
  return NextResponse.json({ ok: true, semaine: idSemaine(sem) });
}
