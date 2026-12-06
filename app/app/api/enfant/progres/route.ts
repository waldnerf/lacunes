import { NextResponse } from "next/server";
import { getSemaine, idSemaine } from "@/lib/content";
import { blocsJour, etatJour } from "@/lib/enfant";
import { get, set } from "@/lib/store";

export const dynamic = "force-dynamic";
// Écrans terminés dans une activité (ne diminue jamais). Quand tout est fait, le jour est marqué terminé.
export async function POST(req: Request) {
  const { jour, bloc, fait } = await req.json();
  const sem = await getSemaine();
  const blocs = Number.isInteger(jour) && jour >= 1 && jour <= sem.jours.length ? blocsJour(sem, jour) : [];
  const b = blocs.find(x => x.id === bloc);
  if (!b || !Number.isInteger(fait) || fait < 0) return NextResponse.json({ ok: false }, { status: 400 });
  const k = "enf:" + idSemaine(sem);
  const p: any = (await get(k)) ?? {};
  const old = typeof p[jour] === "string" ? { fin: p[jour] } : p[jour] ?? {};
  const par = { ...(old.blocs ?? {}) };
  par[bloc] = Math.max(par[bloc] ?? 0, Math.min(fait, b.total));
  const nouveau: any = { ...old, blocs: par };
  if (!nouveau.fin && etatJour(nouveau, blocs).fin) nouveau.fin = new Date().toISOString();
  p[jour] = nouveau;
  await set(k, p);
  return NextResponse.json({ ok: true, fin: !!nouveau.fin });
}
