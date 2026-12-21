import { NextResponse } from "next/server";
import { estParent } from "@/lib/auth";
import { idSemaine } from "@/lib/content";
import { get, set } from "@/lib/store";

export const dynamic = "force-dynamic";
// Import d'une semaine générée par le run Claude (items.json) : contrôle de schéma, puis activation
export async function POST(req: Request) {
  if (!(await estParent())) return NextResponse.json({ erreur: "code requis" }, { status: 401 });
  const s: any = await req.json();
  const erreurs: string[] = [];
  if (!idSemaine(s)) erreurs.push("identifiant de semaine manquant");
  if (!s.date_debut) erreurs.push("date_debut manquante");
  if (!Array.isArray(s.jours) || !s.jours.length) erreurs.push("jours manquants");
  const ids = new Set<string>();
  (s.jours ?? []).forEach((j: any) => (j.blocs ?? []).forEach((b: any) => (b.items ?? []).forEach((it: any) => {
    if (!it.id || !it.competence || !it.format) erreurs.push(`item incomplet dans le jour ${j.jour}`);
    if (ids.has(it.id)) erreurs.push(`id en double : ${it.id}`);
    ids.add(it.id);
  })));
  if (erreurs.length) return NextResponse.json({ ok: false, erreurs: erreurs.slice(0, 10) }, { status: 400 });
  await set("semaine:" + idSemaine(s), s);
  await set("courant", idSemaine(s));
  await set("semaines", [...new Set([...((await get<string[]>("semaines")) ?? []), idSemaine(s)])]);
  return NextResponse.json({ ok: true, semaine: idSemaine(s), items: ids.size });
}
