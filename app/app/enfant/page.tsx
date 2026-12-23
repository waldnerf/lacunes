import Link from "next/link";
import { getSemaine, idSemaine, jourDuJour } from "@/lib/content";
import { blocsJour, etatJour } from "@/lib/enfant";
import Accueil from "../Accueil";
import Rang from "./Rang";
import Onglets from "../Onglets";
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
  const aCorriger: { jour: number; id: string; titre: string }[] = [];
  let nbCorrigees = 0, nbActivites = 0;
  const J = sem.jours.map((j: any) => {
    const bl = blocsJour(sem, j.jour), e = etatJour(prog[j.jour], bl);
    const fin = e.fin || !!res.jours?.[j.jour]?.faite;
    const corrige = (b: any) => !!res.jours?.[j.jour]?.faite || !!res.blocs?.[j.jour + ":" + b.id];
    bl.forEach(b => {
      nbActivites++;
      const fait = fin || (e.par[b.id] ?? 0) >= b.total;
      if (fait && corrige(b)) nbCorrigees++;
      else if (fait) aCorriger.push({ jour: j.jour, id: b.id, titre: b.titre });
    });
    return { ...j, total: e.total, fait: fin ? e.total : e.fait, fin, corr: bl.length > 0 && bl.every(corrige) };
  });
  const totalSem = J.reduce((a: number, j: any) => a + j.total, 0);
  const faitSem = J.reduce((a: number, j: any) => a + j.fait, 0);
  const nbJours = J.filter((j: any) => j.fin).length;

  const prochain = J.find((j: any) => !j.fin && j.jour <= auj) ?? null; // le plus ancien non terminé d'abord
  const retard = prochain && prochain.jour < auj;
  const nom = (n: number) => { const d = new Date(Date.parse(sem.date_debut) + (n - 1) * 86400000); return JOURS[(d.getUTCDay() + 6) % 7]; };
  const pc = (a: number, b: number) => `${b ? (100 * a) / b : 0}%`;

  return (
    <main className="wrap large">
      <div className="top"><h1>Mes exercices</h1><Accueil /></div>
      <Onglets actif="exercices" />

      <Rang />

      <div className="deux">
      <div className="col">
      {prochain ? (
        <Link href={`/enfant/jour/${prochain.jour}`} className="aujourdhui">
          <div className="auj-t">
            <div>
              <small>{retard ? `À rattraper · ${nom(prochain.jour)}` : "Aujourd’hui"}</small>
              <b>Jour {prochain.jour}</b>
              <span>{prochain.titre}</span>
            </div>
            <em>{prochain.fait > 0 ? "Continuer" : "Commencer"}</em>
          </div>
          <div className="prog petit"><span style={{ width: pc(prochain.fait, prochain.total) }} /></div>
          <p className="cnt">{prochain.fait} / {prochain.total} exercices</p>
          <ul>{prochain.blocs.map((b: any) => <li key={b.id}>{b.titre}</li>)}</ul>
        </Link>
      ) : (
        <div className="aujourdhui fini"><small>Aujourd’hui</small><b>Bravo !</b><span>Tout est fait pour aujourd’hui. À demain.</span></div>
      )}

      </div>
      <div className="col">
      <div className="bilan-sem">
        <div><b>Semaine</b><span>{faitSem} / {totalSem} exercices · {nbJours} jour{nbJours > 1 ? "s" : ""} sur {J.length}</span></div>
        <div className="prog"><span style={{ width: pc(faitSem, totalSem) }} /></div>
        <div className="corr-ligne"><span>Activités corrigées</span><b>{nbCorrigees} / {nbActivites}</b></div>
      </div>
      <div className="semaine">
        {J.map((j: any) => {
          const futur = j.jour > auj, cur = prochain && j.jour === prochain.jour;
          return (
            <Link key={j.jour} href={`/enfant/jour/${j.jour}`} className={"jr" + (j.fin ? " ok" : "") + (j.corr ? " corr" : "") + (futur ? " futur" : "") + (cur ? " cur" : "")} aria-label={`Jour ${j.jour} : ${j.fait} sur ${j.total}`}>
              <i>{j.fin ? "✓" : j.jour}</i>
              <span>{nom(j.jour).slice(0, 3)}</span>
              <em>{j.corr ? "corrigé" : `${j.fait}/${j.total}`}</em>
              <div className="mini"><span style={{ width: pc(j.fait, j.total) }} /></div>
            </Link>
          );
        })}
      </div>
      {aCorriger.length > 0 && (
        <div className="acorr">
          <small>À corriger ({aCorriger.length})</small>
          {aCorriger.slice(0, 4).map(a => <Link key={a.jour + a.id} href={`/enfant/jour/${a.jour}/corriger/${a.id}`}><span>Jour {a.jour} · {a.titre}</span><em>Corriger →</em></Link>)}
          {aCorriger.length > 4 && <p>et {aCorriger.length - 4} autre{aCorriger.length - 4 > 1 ? "s" : ""}, dans chaque jour</p>}
        </div>
      )}
      </div>
      </div>
    </main>
  );
}
