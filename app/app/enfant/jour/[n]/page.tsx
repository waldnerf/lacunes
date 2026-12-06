import { notFound } from "next/navigation";
import { getSemaine, idSemaine } from "@/lib/content";
import { get } from "@/lib/store";
import { vueEnfant } from "@/lib/enfant";
import Exercice from "./Exercice";

export const dynamic = "force-dynamic";

export default async function Jour({ params }: { params: Promise<{ n: string }> }) {
  const sem = await getSemaine();
  const n = Number((await params).n);
  if (!(n >= 1 && n <= sem.jours.length)) notFound();
  const v = vueEnfant(sem, n); // vue enfant : sans réponses ni textes de dictée
  const prog: any = (await get("enf:" + idSemaine(sem))) ?? {};
  const res: any = (await get("res:" + idSemaine(sem))) ?? { jours: {} };
  return <Exercice v={v} fait={!!prog[n] || !!res.jours?.[n]?.faite} />;
}
