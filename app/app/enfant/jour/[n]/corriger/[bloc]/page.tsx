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
  const corrige = (b: string) => !!res.jours?.[jour]?.faite || !!res.blocs?.[jour + ":" + b];
  const fait = (b: { id: string; total: number }) => (e.par[b.id] ?? 0) >= b.total;
  const autres = [...bl.slice(i + 1), ...bl.slice(0, Math.max(i, 0))];
  // « Continuer » : la prochaine activité à faire, sinon la prochaine à corriger, sinon le jour
  const aFaire = autres.find(b => !fait(b) && !corrige(b.id)), aCorriger = autres.find(b => (parent || fait(b)) && !corrige(b.id));
  const suite = aFaire ? `/enfant/jour/${jour}?a=${aFaire.id}` : aCorriger ? `/enfant/jour/${jour}/corriger/${aCorriger.id}` : `/enfant/jour/${jour}`;
  return <Encodage key={bloc} init={{ jour, bloc }} suite={suite} enfant />;
}
