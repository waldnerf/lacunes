import { notFound } from "next/navigation";
import { getSemaine, idSemaine } from "@/lib/content";
import { get } from "@/lib/store";
import { vueEnfant, nbEtapes, etatJour } from "@/lib/enfant";
import Exercice from "./Exercice";

export const dynamic = "force-dynamic";

export default async function Jour({ params }: { params: Promise<{ n: string }> }) {
  const sem = await getSemaine();
  const n = Number((await params).n);
  if (!(n >= 1 && n <= sem.jours.length)) notFound();
  const v = vueEnfant(sem, n); // vue enfant : sans réponses ni textes de dictée
  const prog: any = (await get("enf:" + idSemaine(sem))) ?? {};
  const res: any = (await get("res:" + idSemaine(sem))) ?? { jours: {} };
  const e = etatJour(prog[n], nbEtapes(sem, n));
  const fin = e.fin || !!res.jours?.[n]?.faite;
  return <Exercice v={v} fait={fin} start={fin ? 0 : Math.min(e.fait, nbEtapes(sem, n) - 1)} />;
}
