import { NextResponse } from "next/server";
import { getSemaine, idSemaine } from "@/lib/content";
import { nbEtapes } from "@/lib/enfant";
import { get, set } from "@/lib/store";

export const dynamic = "force-dynamic";
// L'enfant indique qu'il a fini sa séance (aucune donnée sensible : un simple drapeau par jour)
export async function POST(req: Request) {
  const { jour } = await req.json();
  const sem = await getSemaine();
  if (!Number.isInteger(jour) || jour < 1 || jour > sem.jours.length) return NextResponse.json({ ok: false }, { status: 400 });
  const k = "enf:" + idSemaine(sem);
  const p: any = (await get(k)) ?? {};
  p[jour] = { fait: nbEtapes(sem, jour), fin: new Date().toISOString() };
  await set(k, p);
  return NextResponse.json({ ok: true });
}
