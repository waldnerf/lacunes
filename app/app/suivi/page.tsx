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

  // notions à retravailler : thèmes (niveau 1) les plus faibles, au moins 3 réponses
  const faibles = taxo.filter(n => n.parent).map(t => {
    const mm2 = mm.filter(m => !!m.noeud && sous(t.id).includes(m.noeud));
    const j = mm2.filter(m => m.juste).length;
    return { id: t.id, nom: t.nom, n: mm2.length, p: mm2.length ? Math.round((100 * j) / mm2.length) : 100 };
  }).filter(x => x.n >= 3 && x.p < 100).sort((x, y) => x.p - y.p || y.n - x.n).slice(0, 4);
  const courante = semaines[semaines.length - 1];

  return (
    <main className="wrap large dash-page">
      <div className="top"><h1>Mes progrès</h1><Accueil /></div>
      <Onglets actif="progres" />

      <div className="dash-haut">
        <Rang />
        <div className="tuiles">
          <div><b>{jours}</b><span>jours travaillés</span></div>
          <div><b>{faits}</b><span>exercices corrigés</span></div>
          <div><b>{justes}</b><span>bonnes réponses</span></div>
        </div>
      </div>

      <div className="dash">
        <section className="pan pan-carte">
          <h2>Carte des progrès</h2>
          <p className="sub">Notions en lignes, semaines en colonnes. Touche une notion pour la détailler, une semaine pour voir ses jours.</p>
          <div className="pan-scroll"><Heatmap par="semaine" lignes={lignes} mesures={mm} /></div>
        </section>

        <div className="dash-droite">
          {courante && (
            <section className="pan">
              <h2>Semaine du {date(courante.debut)}</h2>
              <ol className="jrs">
                {courante.jours.map(j => (
                  <li key={j.jour} className={j.etat}>
                    <Link href={`/suivi/semaine/${courante.id}`} title={`Jour ${j.jour} : ${ETAT[j.etat]}`}>
                      <em>{j.nom}</em><i /><span>{j.score.n ? `${j.score.j}/${j.score.n}` : "–"}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <p className="legende"><i className="fini" /> fait <i className="commence" /> commencé <i /> à faire</p>
            </section>
          )}

          <section className="pan">
            <h2>À retravailler</h2>
            {faibles.length ? (
              <ul className="faibles">
                {faibles.map(x => <li key={x.id}><Link href={`/suivi/${x.id}`}><span>{x.nom}</span><b>{x.p} %</b><i>›</i></Link></li>)}
              </ul>
            ) : <p className="sub">Rien à signaler pour l’instant.</p>}
          </section>

          <section className="pan">
            <h2>Réussite par semaine</h2>
            <div className="colonnes">
              {semaines.map(s => (
                <Link key={s.id} href={`/suivi/semaine/${s.id}`} title={s.score.n ? `${s.score.j} bonnes réponses sur ${s.score.n}` : "Pas encore corrigé"}>
                  <b>{pct(s.score) === null ? "–" : pct(s.score) + " %"}</b>
                  <span><i style={{ height: `${pct(s.score) ?? 0}%` }} /></span>
                  <em>{date(s.debut)}</em>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      {parent ? (
        <section className="pan">
          <h2>Pour les parents : analyses</h2>
          {recentes.filter(s => s.resume).map(s => (
            <details key={s.id} className="imp"><summary>Semaine du {date(s.debut)} · {s.titre}</summary><p>{s.resume}</p></details>
          ))}
          {!recentes.some(s => s.resume) && <p className="sub">Aucune analyse importée pour l’instant.</p>}
        </section>
      ) : (
        <p className="sub"><Link href="/parent">Espace parent</Link> : connectez-vous pour voir les analyses ici.</p>
      )}
    </main>
  );
}
