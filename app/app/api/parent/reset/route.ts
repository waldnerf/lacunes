import { NextResponse } from "next/server";
import { estParent } from "@/lib/auth";
import { getSemaine, idSemaine } from "@/lib/content";
import { blocsJour } from "@/lib/enfant";
import { get, set } from "@/lib/store";

export const dynamic = "force-dynamic";
// Remet à zéro une activité (bloc) ou tout un jour : avancement de l’enfant et correction.
export async function POST(req: Request) {
  if (!(await estParent())) return NextResponse.json({ erreur: "code requis" }, { status: 401 });
  const { jour, bloc } = await req.json();
  const sem = await getSemaine();
  const j = sem.jours.find((x: any) => x.jour === jour);
  if (!j || (bloc && !blocsJour(sem, jour).some(b => b.id === bloc))) return NextResponse.json({ ok: false }, { status: 400 });
  const id = idSemaine(sem);

  const p: any = (await get("enf:" + id)) ?? {};
  if (bloc && typeof p[jour] === "object") { const { fin, ...reste } = p[jour]; const blocs = { ...(reste.blocs ?? {}) }; delete blocs[bloc]; p[jour] = { ...reste, blocs }; }
  else delete p[jour];
  await set("enf:" + id, p);

  const res: any = await get("res:" + id);
  if (res) {
    // si le jour était validé en entier, les autres activités restent corrigées
    if (bloc && res.jours?.[jour]?.faite) for (const b of j.blocs) (res.blocs ||= {})[jour + ":" + b.id] = true;
    delete res.jours?.[jour];
    for (const b of j.blocs) if (!bloc || b.id === bloc) {
      delete res.blocs?.[jour + ":" + b.id];
      for (const it of b.items) delete res.items?.[it.id];
      for (const k of Object.keys(res.items ?? {})) if (k.startsWith(`L:${jour}:${b.id}:`)) delete res.items[k];
    }
    await set("res:" + id, res);
  }
  return NextResponse.json({ ok: true });
}
