import { NextResponse } from "next/server";
import { estParent } from "@/lib/auth";
import { getSemaine, idSemaine } from "@/lib/content";
import { get, set } from "@/lib/store";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  if (!(await estParent())) return NextResponse.json({ erreur: "code requis" }, { status: 401 });
  const body = await req.json();
  const sem = await getSemaine();
  const k = "res:" + idSemaine(sem);
  const res: any = (await get(k)) ?? { items: {}, jours: {}, blocs: {} };
  if (body.id) { // marquer / démarquer une erreur
    if (String(body.id).startsWith("L:") && (body.etat === undefined || body.etat === null)) delete res.items[body.id]; // mot libre : on retire la ligne
    else {
    const r = (res.items[body.id] ||= {});
    if (body.etat === undefined || body.etat === null) delete r.etat; else r.etat = body.etat;
    if (String(body.id).startsWith("L:")) { if (typeof body.mot === "string") r.mot = body.mot.slice(0, 60); if (typeof body.ctx === "string") r.ctx = body.ctx.slice(0, 300); }
    if (typeof body.ecrit === "string") r.ecrit = body.ecrit;
    }
  }
  if (body.terminer) { // clôture du jour : tout ce qui n'est pas une erreur est juste
    const j = sem.jours.find((x: any) => x.jour === body.terminer);
    j?.blocs.forEach((b: any) => b.items.forEach((it: any) => { const r = (res.items[it.id] ||= {}); if (r.etat !== "faux") r.etat = "juste"; }));
    res.jours[body.terminer] = { ...(res.jours[body.terminer] ?? {}), faite: true };
  }
  if (body.valider) { // validation d'une activité : ce qui n'est pas une erreur est juste
    const { jour, bloc } = body.valider;
    const j = sem.jours.find((x: any) => x.jour === jour);
    const b = j?.blocs.find((x: any) => x.id === bloc);
    if (j && b) {
      b.items.forEach((it: any) => { const r = (res.items[it.id] ||= {}); if (r.etat !== "faux") r.etat = "juste"; });
      (res.blocs ||= {})[jour + ":" + bloc] = true;
      if (j.blocs.every((x: any) => res.blocs[jour + ":" + x.id])) res.jours[jour] = { ...(res.jours[jour] ?? {}), faite: true };
    }
  }
  await set(k, res);
  return NextResponse.json({ ok: true });
}
