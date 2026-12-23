import { NextResponse } from "next/server";
import { estParent } from "@/lib/auth";
import { getSemaine, idSemaine } from "@/lib/content";
import { get } from "@/lib/store";

export const dynamic = "force-dynamic";
// Même schéma que l'ancien saisie.html : fr.py analyser lit ce fichier tel quel
export async function GET() {
  if (!(await estParent())) return NextResponse.json({ erreur: "code requis" }, { status: 401 });
  const sem = await getSemaine();
  const res: any = (await get("res:" + idSemaine(sem))) ?? { items: {}, jours: {} };
  const out = {
    quinzaine: idSemaine(sem), version_items: sem.version_items, saisi_le: new Date().toISOString().slice(0, 10),
    jours: sem.jours.map((j: any) => ({ jour: j.jour, faite: !!res.jours[j.jour]?.faite, duree_min: null, humeur: "" })),
    items: Object.entries(res.items).filter(([id, r]: any) => r.etat && !id.startsWith("L:")).map(([id, r]: any) => ({ id, etat: r.etat, ...(r.ecrit && r.etat === "faux" ? { ecrit: r.ecrit } : {}) })),
    mots_libres: Object.entries(res.items).filter(([id, r]: any) => id.startsWith("L:") && r.etat === "faux").map(([id, r]: any) => ({ id, mot: r.mot, contexte: r.ctx, ...(r.ecrit ? { ecrit: r.ecrit } : {}) })),
  };
  return new NextResponse(JSON.stringify(out, null, 1), { headers: { "content-type": "application/json", "content-disposition": "attachment; filename=resultats.json" } });
}
