import Link from "next/link";
import { notFound } from "next/navigation";
import Barre from "../../../../Barre";
import Onglets from "../../../../Onglets";
import { getSemaine } from "@/lib/content";
import { donnees } from "@/lib/semaines";
import { notees, pct } from "@/lib/tableau";

export const dynamic = "force-dynamic";
const long = (t: number) => new Intl.DateTimeFormat("fr-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(t));

export default async function Jour({ params }: { params: Promise<{ id: string; n: string }> }) {
  const p = await params, id = decodeURIComponent(p.id), n = Number(p.n);
  const { semaines, tout, lignes } = await donnees();
  const s = semaines.find(x => x.id === id);
  if (!s || !s.jours.some(j => j.jour === n)) notFound();
  const sem = await getSemaine(id);
  const du = tout.filter(m => m.semaine === id && m.jour === n), mm = notees(du);
  const j = sem.jours.find((x: any) => x.jour === n);
  const activites = j.blocs.map((b: any) => { const ids = new Set(b.items.map((it: any) => it.id)); return { id: b.id, titre: b.titre, x: mm.filter(m => ids.has(m.id)) }; }).filter((a: any) => a.x.length);
  const points = lignes.map(l => { const x = l.m.filter(m => m.semaine === id && m.jour === n); return { ...l, x, faux: x.filter(m => !m.juste) }; })
    .filter(l => l.faux.length); // ordre du cadre fixe
  const libres = du.filter(m => m.id.startsWith("L:"));
  const i = s.jours.findIndex(x => x.jour === n), prec = s.jours[i - 1], suiv = s.jours[i + 1];

  return (
    <main className="wrap large tb">
      <Onglets vue="jour" semaines={semaines} id={id} jour={n} />
      <div className="top"><h1 className="maj">{long(Date.parse(s.debut) + (n - 1) * 86400000)}<small>{mm.length ? `${pct(mm)} % · ${mm.filter(m => m.juste).length} sur ${mm.length}` : "pas encore corrigé"}</small></h1></div>
      <nav className="ariane"><Link href="/suivi">Mes progrès</Link> › <Link href={`/suivi/semaine/${id}`}>{s.titre}</Link> › Jour {n}</nav>

      <div className="tb-deux">
        <section className="pan"><h2>Score par activité</h2>
          {activites.length ? activites.map((a: any) => <Barre key={a.id} nom={a.titre} p={pct(a.x)!} val={`${a.x.filter((m: any) => m.juste).length}/${a.x.length}`} />) : <p className="sub">Pas encore corrigé.</p>}
        </section>
        <section className="pan"><h2>Ce qui a coincé</h2>
          {points.map(l => (
            <div key={l.id} className="douleur">
              <p><Link href={`/suivi/notion/${l.id}`}><b>{l.nom}</b></Link> · {l.faux.length} faux sur {l.x.length}</p>
              <p className="mots">{l.faux.slice(0, 5).map(m => <b key={m.id} title={m.enonce}>{m.attendu}{m.ecrit ? <s>{m.ecrit}</s> : null}</b>)}</p>
              <p className="sub">{l.retenir}</p>
            </div>
          ))}
          {libres.length > 0 && <div className="douleur"><p><b>Autres mots faux en dictée</b></p><p className="mots">{libres.map(m => <b key={m.id} title={m.enonce}>{m.attendu}{m.ecrit ? <s>{m.ecrit}</s> : null}</b>)}</p></div>}
          {!points.length && !libres.length && <p className="sub">{mm.length ? "Aucune erreur. Bravo !" : "Pas encore corrigé."}</p>}
        </section>
      </div>

      <div className="pager">
        {prec ? <Link href={`/suivi/semaine/${id}/jour/${prec.jour}`} className="btn ghost">‹ Jour {prec.jour}</Link> : <span />}
        {suiv ? <Link href={`/suivi/semaine/${id}/jour/${suiv.jour}`} className="btn ghost">Jour {suiv.jour} ›</Link> : <span />}
      </div>
    </main>
  );
}
