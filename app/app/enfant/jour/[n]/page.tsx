import { notFound } from "next/navigation";
import { getSemaine, idSemaine } from "@/lib/content";
import { get } from "@/lib/store";
import { vueEnfant, blocsJour, etatJour } from "@/lib/enfant";
import Exercice from "./Exercice";
import { estParent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Jour({ params }: { params: Promise<{ n: string }> }) {
  const sem = await getSemaine();
  const n = Number((await params).n);
  if (!(n >= 1 && n <= sem.jours.length)) notFound();
  const v = vueEnfant(sem, n); // vue enfant : sans réponses ni textes de dictée
  const prog: any = (await get("enf:" + idSemaine(sem))) ?? {};
  const res: any = (await get("res:" + idSemaine(sem))) ?? { jours: {} };
  const e = etatJour(prog[n], blocsJour(sem, n));
  const parentFait = !!res.jours?.[n]?.faite;
  const j = sem.jours.find((x: any) => x.jour === n);
  // état de correction par activité : { corrige, erreurs }
  const corr: Record<string, { corrige: boolean; erreurs: number; n: number }> = {};
  j.blocs.forEach((b: any) => { corr[b.id] = { corrige: parentFait || !!res.blocs?.[n + ":" + b.id], erreurs: b.items.filter((it: any) => res.items?.[it.id]?.etat === "faux").length, n: b.items.length }; });
  const mots = [...new Set<string>([
    ...j.blocs.flatMap((b: any) => b.items).filter((it: any) => res.items?.[it.id]?.etat === "faux").map((it: any) => String(it.cible ?? it.reponses?.[0] ?? "")),
    ...Object.entries<any>(res.items ?? {}).filter(([k, r]) => k.startsWith(`L:${n}:`) && r.etat === "faux").map(([, r]) => String(r.mot ?? "")),
  ].filter(Boolean))];
  return <Exercice mots={mots} parent={await estParent()} v={v} corr={corr} par={parentFait ? Object.fromEntries(blocsJour(sem, n).map(b => [b.id, b.total])) : e.par} />;
}
