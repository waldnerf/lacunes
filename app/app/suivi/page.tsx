import Link from "next/link";
import Accueil from "../Accueil";
import Rang from "../enfant/Rang";
import Onglets from "../Onglets";
import { estParent } from "@/lib/auth";
import { historique, type Score } from "@/lib/historique";
import { mesures, taxonomie } from "@/lib/mesures";
import Heatmap, { type Ligne } from "./Heatmap";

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
  const mm = await mesures(), taxo = taxonomie();
  const sous = (k: string): string[] => [k, ...taxo.filter(x => x.parent === k).flatMap(x => sous(x.id))];
  const lignes: Ligne[] = taxo.filter(n => !n.parent).flatMap(d => [{ id: d.id, nom: d.nom, niveau: 0, href: `/suivi/${d.id}`, test: (m: any) => !!m.noeud && sous(d.id).includes(m.noeud) } as Ligne, ...taxo.filter(x => x.parent === d.id).map(t => ({ id: t.id, nom: t.nom, niveau: 1, href: `/suivi/${t.id}`, test: (m: any) => !!m.noeud && sous(t.id).includes(m.noeud) } as Ligne))]);

  return (
    <main className="wrap">
      <div className="top"><h1>Mes progrès</h1><Accueil /></div>
      <Onglets actif="progres" />
      <Rang />

      <div className="tuiles">
        <div><b>{jours}</b><span>jours travaillés</span></div>
        <div><b>{faits}</b><span>exercices corrigés</span></div>
        <div><b>{justes}</b><span>bonnes réponses</span></div>
      </div>

      <h2 className="titre">Ma carte des progrès</h2>
      <p className="sub">Chaque ligne est une notion, chaque colonne une semaine. Touche une notion pour la détailler, ou une semaine pour voir ses jours.</p>
      <Heatmap par="semaine" lignes={lignes} mesures={mm} />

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
      <p className="sub">Touche un domaine pour descendre jusqu’aux erreurs précises.</p>
      {branches.filter(b => semaines.some(s => s.branches[b.id])).map(b => {
        const t = semaines.reduce((x, s) => ({ j: x.j + (s.branches[b.id]?.j ?? 0), n: x.n + (s.branches[b.id]?.n ?? 0) }), { j: 0, n: 0 });
        return <Link key={b.id} href={`/suivi/${b.id}`} className="desc"><span><b>{b.nom}</b></span><span className="pc">{pct(t) === null ? "–" : pct(t) + " %"}<small>{t.n} rép.</small></span><i>›</i></Link>;
      })}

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
