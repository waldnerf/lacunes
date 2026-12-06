import { NextResponse } from "next/server";
import { getSemaine, idSemaine } from "@/lib/content";
import { nbEtapes } from "@/lib/enfant";
import { get, set } from "@/lib/store";

export const dynamic = "force-dynamic";
// Nombre d'écrans terminés dans la journée (ne diminue jamais)
export async function POST(req: Request) {
  const { jour, fait } = await req.json();
  const sem = await getSemaine();
  if (!Number.isInteger(jour) || jour < 1 || jour > sem.jours.length || !Number.isInteger(fait) || fait < 0) return NextResponse.json({ ok: false }, { status: 400 });
  const total = nbEtapes(sem, jour);
  const k = "enf:" + idSemaine(sem);
  const p: any = (await get(k)) ?? {};
  const old = typeof p[jour] === "string" ? { fait: total, fin: p[jour] } : p[jour] ?? { fait: 0 };
  p[jour] = { ...old, fait: Math.max(old.fait ?? 0, Math.min(fait, total)) };
  await set(k, p);
  return NextResponse.json({ ok: true });
}
