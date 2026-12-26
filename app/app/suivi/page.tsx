import Link from "next/link";
import { Fragment } from "react";
import Rang from "../enfant/Rang";
import { Case, Courbe, Legende } from "./Visuels";
import { estParent } from "@/lib/auth";
import { analyser } from "@/lib/analyse";
import { historique } from "@/lib/historique";
import { FORMATS, GROUPES, court, etat, evolution, notees, pct, serie, tableau } from "@/lib/tableau";

export const dynamic = "force-dynamic";

export default async function Suivi() {
  const { tout, jours, lignes } = await tableau();
  const { semaines } = await historique();
  const parent = await estParent();
  const debut = tout.map(m => m.debut).sort().pop();
  const semaine = notees(tout.filter(m => m.debut === debut));
  const avecEvo = lignes.map(l => ({ ...l, e: etat(l.m), d: evolution(l.m, tout) }));
  const progres = avecEvo.filter(l => (l.d ?? 0) > 5).sort((a, b) => b.d! - a.d!).slice(0, 3);
  const travail = avecEvo.filter(l => l.e.etat === "faible" || l.e.etat === "moyen").sort((a, b) => a.e.p! - b.e.p!).slice(0, 3);

  const a = analyser(tout, lignes);

  return (
    <main className="wrap large tb">
      <div className="top"><h1>Mes progrès{debut && <small>semaine du {court(debut)}</small>}</h1></div>

      <div className="tb-haut">
        <section className="pan"><h2>Cette semaine</h2><p className="gros">{pct(semaine) === null ? "–" : pct(semaine) + " %"}</p><p>{semaine.filter(m => m.juste).length} réussites sur {semaine.length}</p></section>
        <section className="pan"><h2>Je progresse</h2>{progres.length ? <ul>{progres.map(l => <li key={l.id}><Link href={`/suivi/notion/${l.id}`}>↑ {l.nom}</Link></li>)}</ul> : <p className="sub">Pas encore de comparaison.</p>}</section>
        <section className="pan fort"><h2>À travailler</h2>{travail.length ? <ol>{travail.map(l => <li key={l.id}><Link href={`/suivi/notion/${l.id}`}>{l.nom}</Link></li>)}</ol> : <p className="sub">Rien à signaler.</p>}</section>
      </div>

      {a && (
        <section className="pan analyse">
          <h2>Analyse de la semaine</h2>
          <p>{a.resume}</p>
          {a.acquis.length > 0 && <p><b>Acquis :</b> {a.acquis.join(" · ")}.</p>}
          {a.contenu.map(c => (
            <div key={c.id} className="point">
              <p><Link href={`/suivi/notion/${c.id}`}><b>{c.nom}</b></Link> : {c.p} %. {c.rates.length > 0 && <>À revoir : {c.rates.join(", ")}.</>}</p>
              <p className="sub">{c.retenir}</p>
            </div>
          ))}
          {parent && (
            <>
              <h3>La forme des exercices</h3>
              <ul>{a.forme.map(f => <li key={f}>{f}</li>)}</ul>
              {a.plan.length > 0 && <>
                <h3>Proposition pour les prochains jours</h3>
                <table className="tb-erreurs"><tbody>{a.plan.map(p => <tr key={p.jour}><td>{p.jour}</td><td><b>{p.quoi}</b></td><td>{p.mots.join(", ")}</td></tr>)}</tbody></table>
              </>}
            </>
          )}
        </section>
      )}

      <section className="pan">
        <h2>Réussite par jour</h2>
        <Courbe points={serie(tout, jours)} nom="Toutes les matières" large={900} haut={160} />
        {jours.length > 1 && <p className="axe"><span>{court(jours[0])}</span><span>{court(jours[jours.length - 1])}</span></p>}
      </section>
      <div className="tb-matieres">
        {GROUPES.map(g => {
          const m = lignes.filter(l => l.groupe === g).flatMap(l => l.m);
          return <section key={g} className="pan"><h2>{g}</h2>{notees(m).length ? <Courbe points={serie(m, jours)} nom={g} large={300} haut={110} /> : <p className="sub">Pas encore travaillé.</p>}</section>;
        })}
      </div>

      <section className="pan">
        <table className="tb-grille">
          <thead><tr><th>Ce que j’apprends</th>{FORMATS.map(([f, n]) => <th key={f}>{n}</th>)}<th>Par jour</th></tr></thead>
          <tbody>
            {GROUPES.map(g => (
              <Fragment key={g}>
                <tr className="groupe"><th colSpan={5}>{g}</th></tr>
                {avecEvo.filter(l => l.groupe === g).map(l => (
                  <tr key={l.id}>
                    <td><Link href={`/suivi/notion/${l.id}`}>{l.nom} ›</Link></td>
                    {FORMATS.map(([f, n]) => <td key={f}><Case {...etat(l.m.filter(m => m.format === f))} nom={`${l.nom}, ${n}`} /></td>)}
                    <td><Courbe points={serie(l.m, jours)} nom={l.nom} mini /></td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
        <Legende />
      </section>

      <section className="pan">
        <h2>Voir une semaine jour par jour</h2>
        <p className="semaines">{[...semaines].reverse().map(s => <Link key={s.id} href={`/suivi/semaine/${s.id}`}>Semaine du {court(s.debut)} ›</Link>)}</p>
      </section>
      <Rang />

      {parent ? (
        <section className="pan">
          <h2>Pour les parents : analyses</h2>
          {[...semaines].reverse().filter(s => s.resume).map(s => (
            <details key={s.id} className="imp"><summary>Semaine du {court(s.debut)} · {s.titre}</summary><p>{s.resume}</p></details>
          ))}
          {!semaines.some(s => s.resume) && <p className="sub">Aucune analyse importée pour l’instant.</p>}
        </section>
      ) : (
        <p className="sub"><Link href="/parent">Espace parent</Link> : connectez-vous pour voir les analyses ici.</p>
      )}
    </main>
  );
}
