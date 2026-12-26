import Encodage from "@/app/parent/Encodage";
import { estParent } from "@/lib/auth";
import { getSemaine, idSemaine } from "@/lib/content";
import { blocsJour, etatJour } from "@/lib/enfant";
import { get } from "@/lib/store";

export const dynamic = "force-dynamic";
export default async function Corriger({ params }: { params: Promise<{ n: string; bloc: string }> }) {
  const { n, bloc } = await params;
  // activité suivante qui attend sa correction (pour « Tout corriger »)
  const sem = await getSemaine(), jour = Number(n), id = idSemaine(sem), parent = await estParent();
  const res: any = (await get("res:" + id)) ?? {};
  const bl = sem.jours.find((x: any) => x.jour === jour) ? blocsJour(sem, jour) : [];
  const e = etatJour(((await get("enf:" + id)) as any)?.[jour], bl);
  const i = bl.findIndex(b => b.id === bloc);
  const suivant = [...bl.slice(i + 1), ...bl.slice(0, Math.max(i, 0))].find(b => (parent || (e.par[b.id] ?? 0) >= b.total) && !res.jours?.[jour]?.faite && !res.blocs?.[jour + ":" + b.id])?.id;
  return <Encodage key={bloc} init={{ jour, bloc }} suivant={suivant} enfant />;
}
