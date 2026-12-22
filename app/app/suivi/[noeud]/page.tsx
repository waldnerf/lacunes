import Link from "next/link";
import { notFound } from "next/navigation";
import Accueil from "../../Accueil";
import Heatmap, { type Ligne } from "../Heatmap";
import { ancetres, libelles, mesures, taxonomie, type Mesure } from "@/lib/mesures";

export const dynamic = "force-dynamic";
const pct = (m: Mesure[]) => (m.length ? Math.round((100 * m.filter(x => x.juste).length) / m.length) : null);
const date = (d: string) => new Intl.DateTimeFormat("fr-BE", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(d));

export default async function Noeud({ params }: { params: Promise<{ noeud: string }> }) {
  const { noeud } = await params;
  const id = decodeURIComponent(noeud);
  const taxo = taxonomie(), n = taxo.find(x => x.id === id);
  if (!n) notFound();
  const chemin = ancetres(taxo, id).map(k => taxo.find(x => x.id === k)!);
  const sous = (k: string): string[] => [k, ...taxo.filter(x => x.parent === k).flatMap(x => sous(x.id))];
  const dans = new Set(sous(id));
  const tout = (await mesures()).filter(m => m.noeud && dans.has(m.noeud));
  const semaines = [...new Map(tout.map(m => [m.semaine, m.debut])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const enfants = taxo.filter(x => x.parent === id);
  const lib = libelles();
  const parSemaine = semaines.map(([s, d]) => ({ s, d, p: pct(tout.filter(m => m.semaine === s)), n: tout.filter(m => m.semaine === s).length }));

  // Erreurs précises : regroupées par cible ratée, les répétées d'abord
  const fautes = tout.filter(m => !m.juste);
  const groupes = [...fautes.reduce((a, m) => a.set(m.cle, [...(a.get(m.cle) ?? []), m]), new Map<string, Mesure[]>()).values()]
    .sort((a, b) => b.length - a.length || b[0].debut.localeCompare(a[0].debut));

  const ligne = (nom: string, aide: string | undefined, m: Mesure[], href?: string) => {
    const p = pct(m);
    const contenu = <><span><b>{nom}</b>{aide && <small>{aide}</small>}</span><span className="pc">{p === null ? "–" : p + " %"}<small>{m.length} rép.</small></span></>;
    return href ? <Link key={nom} href={href} className="desc">{contenu}<i>›</i></Link> : <div key={nom} className="desc">{contenu}</div>;
  };
  const comps = [...new Set([...(n.competences ?? []), ...tout.map(m => m.competence)])].filter(c => tout.some(m => m.competence === c));

  return (
    <main className="wrap">
      <div className="top"><h1>{n.nom}</h1><Accueil /></div>
      <nav className="ariane"><Link href="/suivi">Progrès</Link>{chemin.map((c, i) => <span key={c.id}> › {i < chemin.length - 1 ? <Link href={`/suivi/${c.id}`}>{c.nom}</Link> : c.nom}</span>)}</nav>
      {n.aide && <p className="sub">{n.aide}</p>}

      {tout.length === 0 ? <p className="sub" style={{ marginTop: 20 }}>Rien n’a encore été corrigé ici.</p> : <>
        <div className="tuiles">
          <div><b>{pct(tout)} %</b><span>de réussite</span></div>
          <div><b>{tout.length}</b><span>réponses</span></div>
          <div><b>{fautes.length}</b><span>erreurs</span></div>
        </div>

        <h2 className="titre">Carte, semaine après semaine</h2>
        <Heatmap par="semaine" mesures={tout} lignes={[...(enfants.length ? enfants.map(e => ({ id: e.id, nom: e.nom, niveau: 1, href: `/suivi/${e.id}`, test: (m: Mesure) => !!m.noeud && sous(e.id).includes(m.noeud) })) : comps.map(c => ({ id: c, nom: lib[c] ?? c, niveau: 1, test: (m: Mesure) => m.competence === c }))) as Ligne[], { id: id, nom: "Ensemble", niveau: 0, test: () => true }]} />

        <h2 className="titre">Semaine après semaine</h2>
        <div className="colonnes">
          {parSemaine.map(x => <div key={x.s} title={`${x.n} réponses`}><b>{x.p === null ? "–" : x.p + " %"}</b><span><i style={{ height: `${x.p ?? 0}%` }} /></span><em>{date(x.d)}</em></div>)}
        </div>

        {enfants.length > 0 && <>
          <h2 className="titre">Où ça se passe</h2>
          {enfants.map(e => ({ e, m: tout.filter(m => m.noeud && sous(e.id).includes(m.noeud)) })).filter(x => x.m.length).sort((a, b) => (pct(a.m) ?? 0) - (pct(b.m) ?? 0))
            .map(({ e, m }) => ligne(e.nom, e.aide, m, `/suivi/${e.id}`))}
        </>}

        {comps.length > 0 && <>
          <h2 className="titre">Compétences</h2>
          {comps.map(c => ({ c, m: tout.filter(m => m.competence === c) })).sort((a, b) => (pct(a.m) ?? 0) - (pct(b.m) ?? 0)).map(({ c, m }) => ligne(lib[c] ?? c, c, m))}
        </>}

        <h2 className="titre">Erreurs précises{groupes.length ? ` (${fautes.length})` : ""}</h2>
        {groupes.length === 0 && <p className="sub">Aucune erreur ici. Bravo !</p>}
        {groupes.map(g => (
          <details key={g[0].cle} className="err" open={g.length > 1}>
            <summary><b>{g[0].attendu}</b>{g.length > 1 && <em>raté {g.length} fois</em>}<small>{lib[g[0].competence] ?? g[0].competence}</small></summary>
            {g.map(m => <p key={m.id}><span>{date(m.debut)}, jour {m.jour}</span>{m.enonce}<br />attendu : <b>{m.attendu}</b>{m.ecrit ? <> · écrit : <b>{m.ecrit}</b></> : null}</p>)}
          </details>
        ))}
      </>}
    </main>
  );
}
