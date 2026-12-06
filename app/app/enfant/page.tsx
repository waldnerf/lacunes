import Link from "next/link";
import { getSemaine, idSemaine, jourDuJour } from "@/lib/content";
import { get } from "@/lib/store";

export const dynamic = "force-dynamic";
const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

export default async function Tableau() {
  const sem = await getSemaine();
  const id = idSemaine(sem);
  const prog: any = (await get("enf:" + id)) ?? {};
  const res: any = (await get("res:" + id)) ?? { jours: {} };
  const auj = jourDuJour(sem);
  const fait = (n: number) => !!prog[n] || !!res.jours?.[n]?.faite;
  const nbFaits = sem.jours.filter((j: any) => fait(j.jour)).length;
  const jourA = sem.jours.find((j: any) => j.jour === auj);
  const prochain = sem.jours.find((j: any) => !fait(j.jour) && j.jour <= auj) ?? null;
  const cible = prochain ?? (fait(auj) ? null : jourA);
  const retard = prochain && prochain.jour < auj;
  const nom = (n: number) => { const d = new Date(Date.parse(sem.date_debut) + (n - 1) * 86400000); return JOURS[(d.getUTCDay() + 6) % 7]; };

  return (
    <main className="wrap">
      <div className="top"><Link className="nav" href="/" aria-label="Accueil">‹</Link><h1>Mes jours</h1></div>
      <p className="sub">{nbFaits} jour{nbFaits > 1 ? "s" : ""} fait{nbFaits > 1 ? "s" : ""} sur {sem.jours.length}</p>
      <div className="prog"><span style={{ width: `${(100 * nbFaits) / sem.jours.length}%` }} /></div>

      {cible ? (
        <Link href={`/enfant/jour/${cible.jour}`} className="aujourdhui">
          <small>{retard ? `À rattraper · ${nom(cible.jour)}` : "Aujourd’hui"}</small>
          <b>Jour {cible.jour}</b>
          <span>{cible.titre}</span>
          <ul>{cible.blocs.map((b: any) => <li key={b.id}>{b.titre}</li>)}</ul>
          <em>Commencer →</em>
        </Link>
      ) : (
        <div className="aujourdhui fini"><small>Aujourd’hui</small><b>Bravo !</b><span>Tu as tout fait pour aujourd’hui. À demain.</span></div>
      )}

      <div className="semaine">
        {sem.jours.map((j: any) => {
          const f = fait(j.jour), futur = j.jour > auj, cur = cible && j.jour === cible.jour;
          return (
            <Link key={j.jour} href={`/enfant/jour/${j.jour}`} className={"jr" + (f ? " ok" : "") + (futur ? " futur" : "") + (cur ? " cur" : "")} aria-label={`Jour ${j.jour}${f ? " (fait)" : ""}`}>
              <i>{f ? "✓" : j.jour}</i><span>{nom(j.jour).slice(0, 3)}</span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
