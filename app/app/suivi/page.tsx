import Link from "next/link";
import Accueil from "../Accueil";
import Rang from "../enfant/Rang";
import { estParent } from "@/lib/auth";
import { historique, type Score } from "@/lib/historique";

export const dynamic = "force-dynamic";
const pct = (s?: Score) => (s?.n ? Math.round((100 * s.j) / s.n) : null);
const date = (d: string) => new Intl.DateTimeFormat("fr-BE", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(d));
const ETAT = { fini: "fait", commence: "commencé", rien: "pas encore fait" };

export default async function Suivi() {
  const { semaines, branches } = await historique();
  const parent = await estParent();
  const justes = semaines.reduce((a, s) => a + s.score.j, 0);
  const jours = semaines.reduce((a, s) => a + s.jours.filter(j => j.etat === "fini").length, 0);
  const faits = semaines.reduce((a, s) => a + s.score.n, 0);
  const recentes = [...semaines].reverse();

  return (
    <main className="wrap">
      <div className="top"><h1>Mes progrès</h1><Accueil /></div>
      <Rang />

      <div className="tuiles">
        <div><b>{jours}</b><span>jours travaillés</span></div>
        <div><b>{faits}</b><span>exercices corrigés</span></div>
        <div><b>{justes}</b><span>bonnes réponses</span></div>
      </div>

      <h2 className="titre">Mon activité, par semaine</h2>
      {recentes.map(s => (
        <div key={s.id} className="ligne-sem">
          <span>{date(s.debut)}</span>
          <ol>
            {s.jours.map(j => (
              <li key={j.jour} className={j.etat} title={`Jour ${j.jour} : ${ETAT[j.etat]}${j.score.n ? `, ${j.score.j} sur ${j.score.n}` : ""}`}>
                <i /><em>{j.nom}</em>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <p className="legende"><i className="fini" /> fait <i className="commence" /> commencé <i /> à faire</p>

      <h2 className="titre">Ma réussite, semaine après semaine</h2>
      <div className="colonnes">
        {semaines.map(s => (
          <div key={s.id} title={s.score.n ? `${s.score.j} bonnes réponses sur ${s.score.n}` : "Pas encore corrigé"}>
            <b>{pct(s.score) === null ? "–" : pct(s.score) + " %"}</b>
            <span><i style={{ height: `${pct(s.score) ?? 0}%` }} /></span>
            <em>{date(s.debut)}</em>
          </div>
        ))}
      </div>

      <h2 className="titre">Par domaine</h2>
      <div className="defile">
        <table className="domaines">
          <thead><tr><th scope="col">Domaine</th>{semaines.map(s => <th scope="col" key={s.id}>{date(s.debut)}</th>)}</tr></thead>
          <tbody>
            {branches.filter(b => semaines.some(s => s.branches[b.id])).map(b => (
              <tr key={b.id}><th scope="row">{b.nom}</th>{semaines.map(s => <td key={s.id}>{pct(s.branches[b.id]) === null ? "–" : pct(s.branches[b.id]) + " %"}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>

      {parent ? (
        <>
          <h2 className="titre">Pour les parents : analyses</h2>
          {recentes.filter(s => s.resume).map(s => (
            <details key={s.id} className="imp"><summary>Semaine du {date(s.debut)} · {s.titre}</summary><p>{s.resume}</p></details>
          ))}
          {!recentes.some(s => s.resume) && <p className="sub">Aucune analyse importée pour l’instant.</p>}
        </>
      ) : (
        <p className="sub"><Link href="/parent">Espace parent</Link> : connectez-vous pour voir les analyses ici.</p>
      )}
    </main>
  );
}
