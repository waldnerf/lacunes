import Link from "next/link";
import { notFound } from "next/navigation";
import { Case, Courbe, Legende } from "../../Visuels";
import type { Mesure } from "@/lib/mesures";
import { NOMS_ETAT, PERSONNES, TYPES, court, dateDe, etat, notees, pct, serie, tableau, verbePersonne } from "@/lib/tableau";

export const dynamic = "force-dynamic";

export default async function Notion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { tout, jours, lignes, taxo } = await tableau();
  const l = lignes.find(x => x.id === id);
  if (!l) notFound();
  const e = etat(l.m), m = notees(l.m);

  // conjugaison : verbe × personne ; sinon : sous-notion × type d'exercice
  const conj = l.groupe === "Conjugaison";
  const formes = new Map(tout.filter(x => x.verbe).map(x => [x.attendu.toLowerCase(), x.verbe!]));
  const vp = new Map(m.map(x => [x, verbePersonne(x, formes)]));
  const types = [...new Set(m.map(x => x.type))];
  const nomNoeud = (n: string | null) => taxo.find(x => x.id === n)?.nom ?? "Autres";
  const colonnes: [string, string][] = conj ? PERSONNES.map(p => [p, p]) : types.map(t => [t, TYPES[t] ?? t]);
  const ligneDe = (x: Mesure) => (conj ? vp.get(x)?.verbe ?? null : nomNoeud(x.noeud));
  const colonneDe = (x: Mesure) => (conj ? vp.get(x)?.personne : x.type);
  const rangs = [...new Set(m.map(ligneDe).filter((x): x is string => !!x))]
    .map(nom => ({ nom, m: m.filter(x => ligneDe(x) === nom) }))
    .sort((a, b) => pct(a.m)! - pct(b.m)!);
  // une case de ce détail porte souvent sur une ou deux réponses : signalé par le contour pointillé
  const detail = (x: Mesure[]) => { const p = pct(x); return { p, n: x.length, etat: p === null ? "vide" as const : x.length < 5 ? "peu" as const : "bon" as const }; };
  const horsGrille = conj ? m.filter(x => !vp.get(x)).length : 0;

  const fautes = l.m.filter(x => !x.juste);
  const groupes = [...fautes.reduce((a, x) => a.set(x.cle, [...(a.get(x.cle) ?? []), x]), new Map<string, Mesure[]>()).values()]
    .sort((a, b) => b.length - a.length || dateDe(b[0]).localeCompare(dateDe(a[0])));

  return (
    <main className="wrap large tb">
      <nav className="ariane"><Link href="/suivi">‹ Mes progrès</Link> › {l.groupe}</nav>
      <div className="top"><h1>{l.nom}<small>{e.p === null ? "pas encore travaillé" : `${m.filter(x => x.juste).length} sur ${m.length}, ${NOMS_ETAT[e.etat]}`}</small></h1></div>
      <section className="pan"><h2>À retenir</h2><p>{l.retenir}</p></section>

      {rangs.length > 0 && (
        <section className="pan">
          <h2>{conj ? "Quel verbe, quelle personne" : "Quelle notion, quel exercice"}</h2>
          <table className="tb-grille detail">
            <thead><tr><th />{colonnes.map(([c, n]) => <th key={c}>{n}</th>)}<th>Réussi</th></tr></thead>
            <tbody>{rangs.map(r => (
              <tr key={r.nom}>
                <td>{r.nom}</td>
                {colonnes.map(([c, n]) => <td key={c}><Case {...detail(r.m.filter(x => colonneDe(x) === c))} nom={`${r.nom}, ${n}`} /></td>)}
                <td className="nb">{r.m.filter(x => x.juste).length} sur {r.m.length}</td>
              </tr>
            ))}</tbody>
          </table>
          <Legende />
          {horsGrille > 0 && <p className="sub">{horsGrille} réponse(s) de dictée ou de réécriture ne sont pas dans cette grille.</p>}
        </section>
      )}

      {m.length > 0 && (
        <div className="tb-deux">
          <section className="pan"><h2>Dans le temps</h2><Courbe points={serie(l.m, jours)} nom={l.nom} large={400} haut={150} /></section>
          <section className="pan"><h2>Par type d’exercice</h2>
            {types.map(t => { const x = m.filter(v => v.type === t); return (
              <div key={t} className="tb-barre"><p><span>{TYPES[t] ?? t}</span><em>{x.filter(v => v.juste).length} sur {x.length}</em></p><span><i style={{ width: `${pct(x)}%` }} /></span></div>
            ); })}
          </section>
        </div>
      )}

      <section className="pan">
        <h2>Mes erreurs</h2>
        {groupes.length ? (
          <table className="tb-erreurs">
            <thead><tr><th>Il fallait écrire</th><th>Exercice</th><th>J’ai écrit</th><th>Quand</th></tr></thead>
            <tbody>{groupes.map(g => (
              <tr key={g[0].id}>
                <td><b>{g[0].attendu}</b>{g.length > 1 && <em> {g.length} fois</em>}</td>
                <td>{g[0].enonce}</td>
                <td>{g.map(x => x.ecrit).filter(Boolean).join(", ") || "non noté"}</td>
                <td>{[...new Set(g.map(x => court(dateDe(x))))].join(", ")}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="sub">Aucune erreur.</p>}
      </section>
    </main>
  );
}
