import Link from "next/link";
import { notFound } from "next/navigation";
import Accueil from "../../../Accueil";
import Heatmap, { type Ligne } from "../../Heatmap";
import { historique, type Score } from "@/lib/historique";
import { libelles, mesures, taxonomie, type Mesure } from "@/lib/mesures";

export const dynamic = "force-dynamic";
const pct = (s: Score) => (s.n ? Math.round((100 * s.j) / s.n) : null);
const date = (t: number) => new Intl.DateTimeFormat("fr-BE", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(t));
const JOURS: Record<string, string> = { lun: "Lundi", mar: "Mardi", mer: "Mercredi", jeu: "Jeudi", ven: "Vendredi", sam: "Samedi", dim: "Dimanche" };
const ETAT = { fini: "fait", commence: "commencé", rien: "à faire" };

export default async function Semaine({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { semaines } = await historique();
  const sem = semaines.find(s => s.id === decodeURIComponent(id));
  if (!sem) notFound();
  const taxo = taxonomie(), lib = libelles();
  const sous = (k: string): string[] => [k, ...taxo.filter(x => x.parent === k).flatMap(x => sous(x.id))];
  const mm = (await mesures()).filter(m => m.semaine === sem.id);
  const lignes: Ligne[] = taxo.filter(n => !n.parent).flatMap(d => [{ id: d.id, nom: d.nom, niveau: 0, href: `/suivi/${d.id}`, test: (m: Mesure) => !!m.noeud && sous(d.id).includes(m.noeud) }, ...taxo.filter(x => x.parent === d.id).map(t => ({ id: t.id, nom: t.nom, niveau: 1, href: `/suivi/${t.id}`, test: (m: Mesure) => !!m.noeud && sous(t.id).includes(m.noeud) }))]);
  const t0 = Date.parse(sem.debut);
  const idx = semaines.findIndex(s => s.id === sem.id);
  const prec = semaines[idx - 1], suiv = semaines[idx + 1];

  return (
    <main className="wrap">
      <div className="top"><h1>Semaine du {date(t0)}</h1><Accueil /></div>
      <nav className="ariane"><Link href="/suivi">Progrès</Link> › {sem.titre}</nav>

      <div className="tuiles">
        <div><b>{pct(sem.score) ?? "–"}{sem.score.n ? " %" : ""}</b><span>de réussite</span></div>
        <div><b>{sem.jours.filter(j => j.etat === "fini").length}/{sem.jours.length}</b><span>jours faits</span></div>
        <div><b>{sem.score.n - sem.score.j}</b><span>erreurs</span></div>
      </div>

      <h2 className="titre">Mes jours</h2>
      <div className="jours">
        {sem.jours.map(j => (
          <a key={j.jour} href={`#jour-${j.jour}`} className={"jour " + j.etat}>
            <em>{JOURS[j.nom] ?? j.nom}</em>
            <b>{pct(j.score) === null ? "–" : pct(j.score) + " %"}</b>
            <span>{ETAT[j.etat]}</span>
          </a>
        ))}
      </div>

      <h2 className="titre">Carte, jour après jour</h2>
      <Heatmap par="jour" lignes={lignes} mesures={mm} />

      <h2 className="titre">Jour par jour</h2>
      {sem.jours.map(j => {
        const du = mm.filter(m => m.jour === j.jour), fautes = du.filter(m => !m.juste);
        return (
          <section key={j.jour} id={`jour-${j.jour}`} className="jour-det">
            <h3>{JOURS[j.nom] ?? j.nom} {date(t0 + (j.jour - 1) * 86400000)} <small>{pct(j.score) === null ? ETAT[j.etat] : `${pct(j.score)} % · ${j.score.j} sur ${j.score.n}`}</small></h3>
            {du.length === 0 && <p className="sub">Pas encore corrigé.</p>}
            {du.length > 0 && fautes.length === 0 && <p className="sub">Aucune erreur. Bravo !</p>}
            {fautes.map(m => (
              <details key={m.id} className="err"><summary><b>{m.attendu}</b><small>{lib[m.competence] ?? m.competence}</small></summary>
                <p>{m.enonce}<br />attendu : <b>{m.attendu}</b>{m.ecrit ? <> · écrit : <b>{m.ecrit}</b></> : null}</p></details>
            ))}
          </section>
        );
      })}

      <div className="pager">
        {prec ? <Link href={`/suivi/semaine/${prec.id}`} className="btn ghost">‹ {date(Date.parse(prec.debut))}</Link> : <span />}
        {suiv ? <Link href={`/suivi/semaine/${suiv.id}`} className="btn ghost">{date(Date.parse(suiv.debut))} ›</Link> : <span />}
      </div>
    </main>
  );
}
