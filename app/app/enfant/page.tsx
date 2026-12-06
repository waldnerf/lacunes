import Link from "next/link";
import { getSemaine, idSemaine, jourDuJour } from "@/lib/content";
import { nbEtapes, etatJour } from "@/lib/enfant";
import { get } from "@/lib/store";

export const dynamic = "force-dynamic";
const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

export default async function Tableau() {
  const sem = await getSemaine();
  const id = idSemaine(sem);
  const prog: any = (await get("enf:" + id)) ?? {};
  const res: any = (await get("res:" + id)) ?? { jours: {} };
  const auj = jourDuJour(sem);

  // par jour : exercices faits / total
  const J = sem.jours.map((j: any) => {
    const total = nbEtapes(sem, j.jour);
    const e = etatJour(prog[j.jour], total);
    const fin = e.fin || !!res.jours?.[j.jour]?.faite;
    return { ...j, total, fait: fin ? total : e.fait, fin };
  });
  const totalSem = J.reduce((a: number, j: any) => a + j.total, 0);
  const faitSem = J.reduce((a: number, j: any) => a + j.fait, 0);
  const nbJours = J.filter((j: any) => j.fin).length;

  const prochain = J.find((j: any) => !j.fin && j.jour <= auj) ?? null; // le plus ancien non terminé d'abord
  const retard = prochain && prochain.jour < auj;
  const nom = (n: number) => { const d = new Date(Date.parse(sem.date_debut) + (n - 1) * 86400000); return JOURS[(d.getUTCDay() + 6) % 7]; };
  const pc = (a: number, b: number) => `${b ? (100 * a) / b : 0}%`;

  return (
    <main className="wrap">
      <div className="top"><Link className="nav" href="/" aria-label="Accueil">‹</Link><h1>Mes exercices</h1></div>

      <div className="bilan-sem">
        <div><b>Semaine</b><span>{faitSem} / {totalSem} exercices · {nbJours} jour{nbJours > 1 ? "s" : ""} sur {J.length}</span></div>
        <div className="prog"><span style={{ width: pc(faitSem, totalSem) }} /></div>
      </div>

      {prochain ? (
        <Link href={`/enfant/jour/${prochain.jour}`} className="aujourdhui">
          <small>{retard ? `À rattraper · ${nom(prochain.jour)}` : "Aujourd’hui"}</small>
          <b>Jour {prochain.jour}</b>
          <span>{prochain.titre}</span>
          <div className="prog petit"><span style={{ width: pc(prochain.fait, prochain.total) }} /></div>
          <p className="cnt">{prochain.fait} / {prochain.total} exercices</p>
          <ul>{prochain.blocs.map((b: any) => <li key={b.id}>{b.titre}</li>)}</ul>
          <em>{prochain.fait > 0 ? "Continuer →" : "Commencer →"}</em>
        </Link>
      ) : (
        <div className="aujourdhui fini"><small>Aujourd’hui</small><b>Bravo !</b><span>Tout est fait pour aujourd’hui. À demain.</span></div>
      )}

      <div className="semaine">
        {J.map((j: any) => {
          const futur = j.jour > auj, cur = prochain && j.jour === prochain.jour;
          return (
            <Link key={j.jour} href={`/enfant/jour/${j.jour}`} className={"jr" + (j.fin ? " ok" : "") + (futur ? " futur" : "") + (cur ? " cur" : "")} aria-label={`Jour ${j.jour} : ${j.fait} sur ${j.total}`}>
              <i>{j.fin ? "✓" : j.jour}</i>
              <span>{nom(j.jour).slice(0, 3)}</span>
              <em>{j.fait}/{j.total}</em>
              <div className="mini"><span style={{ width: pc(j.fait, j.total) }} /></div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
