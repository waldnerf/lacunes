import { NextResponse } from "next/server";
import { getSemaine, idSemaine } from "@/lib/content";
import { get, set } from "@/lib/store";
import { estParent } from "@/lib/auth";
import { ordreOptions, LETTRES, blocsJour, etatJour } from "@/lib/enfant";

export const dynamic = "force-dynamic";
// Auto-correction par l'enfant (sans code parent) : réponses d'UNE activité, seulement une fois qu'il l'a terminée.
async function contexte(jour: number, bloc: string) {
  const sem = await getSemaine();
  const j = sem.jours.find((x: any) => x.jour === jour);
  const b = j?.blocs.find((x: any) => x.id === bloc);
  if (!j || !b) return { err: NextResponse.json({ erreur: "introuvable" }, { status: 404 }) };
  const prog = ((await get("enf:" + idSemaine(sem))) ?? {})[jour];
  const lignes = blocsJour(sem, jour), st = etatJour(prog, lignes);
  const tot = lignes.find(l => l.id === bloc)?.total ?? 0;
  if ((st.par[bloc] ?? 0) < tot && !(await estParent())) return { err: NextResponse.json({ erreur: "termine d'abord l'activité" }, { status: 403 }) };
  return { sem, j, b };
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const jour = Number(u.searchParams.get("jour")), bloc = u.searchParams.get("bloc") ?? "";
  const c: any = await contexte(jour, bloc);
  if (c.err) return c.err;
  const { sem, j, b } = c;
  const res = (await get("res:" + idSemaine(sem))) ?? { items: {}, jours: {}, blocs: {} };
  const act = blocsJour(sem, j.jour);
  const debut = act.slice(0, act.findIndex(l => l.id === b.id)).reduce((a, l) => a + l.total, 0);
  const bb = { ...b, debut, rang: j.blocs.indexOf(b) + 1, nb: j.blocs.length, items: b.items.map((it: any) => it.type === "R-QCM" ? { ...it, lettre: LETTRES[ordreOptions(it).indexOf(it.reponses[0])] } : it) };
  return NextResponse.json({ semaine: { id: idSemaine(sem), titre: sem.titre, jours: [{ jour: j.jour, titre: j.titre, consignes_parent: [], blocs: [bb] }] }, res, enf: {} });
}

export async function POST(req: Request) {
  const body = await req.json();
  const jour = Number(body.jour ?? body.valider?.jour), bloc = String(body.bloc ?? body.valider?.bloc ?? "");
  const c: any = await contexte(jour, bloc);
  if (c.err) return c.err;
  const { sem, j, b } = c;
  const k = "res:" + idSemaine(sem);
  const res: any = (await get(k)) ?? { items: {}, jours: {}, blocs: {} };
  const ids = new Set(b.items.map((it: any) => it.id));
  if (body.id) {
    const libre = String(body.id).startsWith(`L:${jour}:${bloc}:`); // mot quelconque du texte, hors mots ciblés
    if (!libre && !ids.has(body.id)) return NextResponse.json({ erreur: "item hors activité" }, { status: 400 });
    if (libre && (body.etat === undefined || body.etat === null)) delete res.items[body.id];
    else {
    const r = (res.items[body.id] ||= {});
    if (body.etat === undefined || body.etat === null) delete r.etat; else r.etat = body.etat === "faux" ? "faux" : "juste";
    if (typeof body.ecrit === "string") r.ecrit = body.ecrit.slice(0, 80);
    if (libre) { if (typeof body.mot === "string") r.mot = body.mot.slice(0, 60); if (typeof body.ctx === "string") r.ctx = body.ctx.slice(0, 300); }
    }
  }
  if (body.valider) {
    b.items.forEach((it: any) => { const r = (res.items[it.id] ||= {}); if (r.etat !== "faux") r.etat = "juste"; });
    (res.blocs ||= {})[jour + ":" + bloc] = true;
    if (j.blocs.every((x: any) => res.blocs[jour + ":" + x.id])) res.jours[jour] = { ...(res.jours[jour] ?? {}), faite: true };
  }
  await set(k, res);
  return NextResponse.json({ ok: true });
}
