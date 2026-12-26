import Link from "next/link";
import type { Bilan } from "@/lib/historique";

// les trois vues : ensemble, semaine, jour. Par défaut : la dernière semaine et le dernier jour corrigés.
export default function Onglets({ vue, semaines, id, jour }: { vue: "ensemble" | "semaine" | "jour"; semaines: Bilan[]; id?: string; jour?: number }) {
  const s = semaines.find(x => x.id === id) ?? [...semaines].reverse().find(x => x.score.n) ?? semaines[semaines.length - 1];
  const j = jour ?? [...(s?.jours ?? [])].reverse().find(x => x.score.n)?.jour ?? 1;
  const liens = [["ensemble", "Vue d’ensemble", "/suivi"], ["semaine", "Semaine", s ? `/suivi/semaine/${s.id}` : "/suivi"], ["jour", "Jour", s ? `/suivi/semaine/${s.id}/jour/${j}` : "/suivi"]];
  return (
    <nav className="onglets-vue" aria-label="Vues">
      {liens.map(([k, nom, href]) => <Link key={k} href={href} aria-current={k === vue ? "page" : undefined}>{nom}</Link>)}
    </nav>
  );
}
