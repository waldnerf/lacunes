import Link from "next/link";
import { notFound } from "next/navigation";
import Barre from "../../Barre";
import { CadreSujets } from "../../Cadre";
import Onglets from "../../Onglets";
import { Case, Legende } from "../../Visuels";
import { donnees, erreurs, nomSemaine, parCompetence } from "@/lib/semaines";
import { court, etat, notees, pct } from "@/lib/tableau";
import type { Mesure } from "@/lib/mesures";

export const dynamic = "force-dynamic";
const nomJour = (t: number) => new Intl.DateTimeFormat("fr-BE", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(new Date(t));

export default async function Semaine({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { semaines, tout, lignes } = await donnees();
  const i = semaines.findIndex(s => s.id === decodeURIComponent(id));
  if (i < 0) notFound();
  const sem = semaines[i], prec = semaines[i - 1], suiv = semaines[i + 1];
  const mm = notees(tout).filter(m => m.semaine === sem.id);
  const jours = sem.jours.map(j => ({ n: j.jour, nom: nomJour(Date.parse(sem.debut) + (j.jour - 1) * 86400000), m: mm.filter(m => m.jour === j.jour), lien: `/suivi/semaine/${sem.id}/jour/${j.jour}` }));
  const sujets = lignes.map(l => ({ ...l, m: l.m.filter(m => m.semaine === sem.id) }));
  const grille = [
    ...lignes.map(l => ({ nom: l.nom, m: l.m.filter(m => m.semaine === sem.id) })),
    { nom: "Dictée de mots", m: mm.filter((m: Mesure) => m.type === "PHONO") },
    { nom: "Dictée de phrases", m: mm.filter((m: Mesure) => m.type === "P-DICT") },
  ];

  return (
    <main className="wrap large tb">
      <Onglets vue="semaine" semaines={semaines} id={sem.id} />
      <div className="top"><h1>Semaine du {court(sem.debut)}<small>{pct(mm) === null ? "pas encore corrigée" : `${pct(mm)} % · ${mm.filter(m => m.juste).length} sur ${mm.length}`}</small></h1></div>
      <nav className="ariane"><Link href="/suivi">Mes progrès</Link> › {sem.titre}</nav>

      <div className="tb-deux">
        <section className="pan"><h2>Réussite par jour <small>touche un jour</small></h2>
          <div className="colonnes">
            {jours.map(j => { const p = pct(j.m); return (
              <Link key={j.n} href={j.lien} data-tip={p === null ? `${j.nom} : pas corrigé` : `${j.nom} : ${p} % de réussite, ${j.m.filter(m => m.juste).length} sur ${j.m.length}`} aria-label={`${j.nom} : ${p === null ? "pas corrigé" : p + " %"}`}>
                <em>{p === null ? "–" : p + " %"}</em><i style={{ height: p ?? 0 }} /><span>{j.nom}</span>
              </Link>
            ); })}
          </div>
        </section>
        <section className="pan"><h2>Compétences travaillées <small>% d’erreurs</small></h2>
          {parCompetence(mm).length ? parCompetence(mm).filter(c => c.faux).slice(0, 6).map(c => <Barre key={c.c} nom={c.nom} p={erreurs(c.m)} val={`${erreurs(c.m)} %`} sous={`${c.faux} faux sur ${c.n}`} />) : <p className="sub">Pas encore de corrections.</p>}
        </section>
      </div>
      <section className="pan"><h2>Sujets <small>% d’erreurs</small></h2><CadreSujets lignes={sujets} /></section>

      {(
        <section className="pan">
          <h2>Sujet par jour</h2>
          <div className="defile">
            <table className="tb-sem">
              <thead><tr><th />{jours.map(j => <th key={j.n} scope="col"><Link href={j.lien}>{j.nom}</Link></th>)}</tr></thead>
              <tbody>
                {grille.map(l => (
                  <tr key={l.nom}><th scope="row">{l.nom}</th>
                    {jours.map(j => { const x = l.m.filter(m => m.jour === j.n), e = etat(x); return (
                      <td key={j.n}>{x.length ? <Link href={j.lien}><Case etat={e.etat} p={e.p} n={e.n} nom={`${l.nom}, ${j.nom}`} /></Link> : <span className="case vide" />}</td>
                    ); })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Legende />
        </section>
      )}

      <div className="pager">
        {prec ? <Link href={`/suivi/semaine/${prec.id}`} className="btn ghost">‹ {nomSemaine(prec)}</Link> : <span />}
        {suiv ? <Link href={`/suivi/semaine/${suiv.id}`} className="btn ghost">{nomSemaine(suiv)} ›</Link> : <span />}
      </div>
    </main>
  );
}
