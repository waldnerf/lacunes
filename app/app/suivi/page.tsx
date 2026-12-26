import Link from "next/link";
import { CadreCompetences, CadreSujets } from "./Cadre";
import Grille from "./Grille";
import Onglets from "./Onglets";
import { Courbe, Legende } from "./Visuels";
import { estParent } from "@/lib/auth";
import { analyser } from "@/lib/analyse";
import { cellule, donnees, nomSemaine } from "@/lib/semaines";
import Rang from "../enfant/Rang";
import { court, dateDe, notees, pct, serie, tableau } from "@/lib/tableau";

export const dynamic = "force-dynamic";

export default async function Suivi() {
  const { semaines, tout, lignes } = await donnees();
  const parent = await estParent();
  const jours = [...new Set(tout.map(dateDe))].sort().slice(-14);

  // erreurs de la dernière semaine qui a des corrections, sur le cadre fixe
  const derniere = [...semaines].reverse().find(s => notees(tout).some(m => m.semaine === s.id));
  const recent = (m: typeof tout) => notees(m).filter(x => x.semaine === derniere?.id);

  const colonnes = semaines.slice(-6).map(s => ({ id: s.id, nom: nomSemaine(s) }));
  const sems = semaines.slice(-6);
  const competents = lignes.map(l => ({ nom: l.nom, cellules: sems.map(s => cellule(l.m, s)) }));
  const dictees = ([["PHONO", "Dictée de mots"], ["P-DICT", "Dictée de phrases"]] as const).map(([t, nom]) => {
    const m = tout.filter(x => x.type === t);
    return { nom, cellules: sems.map(s => cellule(m, s, m.filter(x => x.id.startsWith("L:")))) };
  });

  const tb = await tableau();
  const a = analyser(tb.tout, tb.lignes);

  return (
    <main className="wrap large tb">
      <Onglets vue="ensemble" semaines={semaines} />
      <section className="pan">
        <div className="tb-tete">
          <div><h1 className="tb-titre">Mes progrès</h1><p className="sub">Réussite par jour</p></div>
          <Rang compact />
        </div>
        <Courbe points={serie(tout, jours)} nom="Réussite par jour" large={900} haut={170} />
        {jours.length > 1 && <p className="axe"><span>{court(jours[0])}</span><span>{court(jours[jours.length - 1])}</span></p>}
      </section>

      <section className="pan"><h2>Sujets <small>% d’erreurs{derniere ? `, ${nomSemaine(derniere)}` : ""}</small></h2>
        <CadreSujets lignes={lignes.map(l => ({ ...l, m: recent(l.m) }))} />
      </section>
      <section className="pan"><h2>Compétences <small>% d’erreurs{derniere ? `, ${nomSemaine(derniere)}` : ""}</small></h2>
        <CadreCompetences mesures={recent(tout)} />
      </section>

      <Grille titre="Sujets, semaine après semaine" semaines={colonnes} lignes={competents} />
      <Grille titre="Dictées, semaine après semaine" semaines={colonnes} lignes={dictees} />
      <Legende />

      {a && (
        <details className="pan analyse">
          <summary>Analyse de la semaine</summary>
          <p>{a.resume}</p>
          {a.contenu.map(c => <div key={c.id} className="point"><p><Link href={`/suivi/notion/${c.id}`}><b>{c.nom}</b></Link> : {c.p} %.</p><p className="sub">{c.retenir}</p></div>)}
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
        </details>
      )}

      {parent ? (
        <section className="pan">
          <h2>Pour les parents : analyses</h2>
          {[...semaines].reverse().filter(s => s.resume).map(s => <details key={s.id} className="imp"><summary>Semaine du {court(s.debut)} · {s.titre}</summary><p>{s.resume}</p></details>)}
          {!semaines.some(s => s.resume) && <p className="sub">Aucune analyse importée pour l’instant.</p>}
        </section>
      ) : (
        <p className="sub"><Link href="/parent">Espace parent</Link> : connectez-vous pour voir les analyses ici.</p>
      )}
    </main>
  );
}
