"use client";
// Bilan calculé en direct à partir des corrections : score total, par branche, points forts, lacunes.
const SEUIL_LACUNE = 0.6, SEUIL_FORT = 0.85, MIN = 2;
type Stat = { j: number; n: number };
const add = (m: Record<string, Stat>, k: string, ok: boolean) => { const s = (m[k] ||= { j: 0, n: 0 }); s.n++; if (ok) s.j++; };
const pct = (s?: Stat) => (s && s.n ? s.j / s.n : 0);
const P = (x: number) => Math.round(100 * x) + " %";
const FMT: Record<string, string> = { R: "Choisir", C: "Compléter", P: "Écrire" };

function Barre({ v }: { v: number }) { return <div className="bar8"><span style={{ width: `${100 * v}%` }} /></div>; }

export default function Bilan({ data, res, comps }: { data: any; res: any; comps: any }) {
  const tot: Stat = { j: 0, n: 0 }, fam: Record<string, Stat> = {}, comp: Record<string, Stat> = {}, fmt: Record<string, Stat> = {};
  let nbItems = 0;
  data.jours.forEach((j: any) => j.blocs.forEach((b: any) => b.items.forEach((it: any) => {
    nbItems++;
    const e = res.items[it.id]?.etat;
    if (e !== "juste" && e !== "faux") return;
    const ok = e === "juste", c = comps.competences[it.competence];
    tot.n++; if (ok) tot.j++;
    add(fmt, it.format, ok);
    add(fam, c ? c.famille : "S", ok);          // S = test des sons (PHONO)
    add(comp, it.competence, ok);
  })));
  const nomFam = (f: string) => (f === "S" ? "Sons (écrire ce qu’on entend)" : comps.familles[f]);
  const nomComp = (k: string) => (k === "PHONO" ? "Écrire des mots entendus" : comps.competences[k]?.libelle ?? k);
  const liste = Object.entries(comp).filter(([, s]) => s.n >= MIN).map(([k, s]) => ({ k, s, v: pct(s) }));
  const forts = liste.filter(x => x.v >= SEUIL_FORT).sort((a, b) => b.v - a.v || b.s.n - a.s.n);
  const lacunes = liste.filter(x => x.v < SEUIL_LACUNE).sort((a, b) => a.v - b.v || b.s.n - a.s.n);
  const aConsolider = liste.filter(x => x.v >= SEUIL_LACUNE && x.v < SEUIL_FORT).sort((a, b) => a.v - b.v);
  const peu = Object.keys(comp).length - liste.length;

  if (tot.n === 0) return <p className="sub" style={{ marginTop: 24 }}>Le bilan apparaît dès qu’une activité est corrigée.</p>;
  const Ligne = ({ x }: { x: { k: string; s: Stat; v: number } }) => (
    <li><span>{nomComp(x.k)}</span><b>{P(x.v)}</b><em>{x.s.j}/{x.s.n}</em></li>
  );
  return (
    <div className="bilan">
      <div className="score"><b>{P(pct(tot))}</b><span>réussite sur {tot.n} exercices corrigés (sur {nbItems})</span><Barre v={pct(tot)} /></div>

      <h2>Par branche</h2>
      {Object.keys(fam).sort().map(f => (
        <div className="br" key={f}><div><b>{nomFam(f)}</b><span>{P(pct(fam[f]))} <em>{fam[f].j}/{fam[f].n}</em></span></div><Barre v={pct(fam[f])} /></div>
      ))}
      <p className="fmt">{["R", "C", "P"].filter(f => fmt[f]).map(f => <span key={f}>{FMT[f]} <b>{P(pct(fmt[f]))}</b></span>)}</p>

      <h2>Points forts</h2>
      {forts.length ? <ul className="liste">{forts.slice(0, 6).map(x => <Ligne key={x.k} x={x} />)}</ul> : <p className="vide">Pas encore de point fort (au moins {MIN} exercices et {P(SEUIL_FORT)} de réussite).</p>}

      <h2>Lacunes</h2>
      {lacunes.length ? <ul className="liste">{lacunes.slice(0, 8).map(x => <Ligne key={x.k} x={x} />)}</ul> : <p className="vide">Aucune lacune détectée pour l’instant (moins de {P(SEUIL_LACUNE)} de réussite).</p>}

      {aConsolider.length > 0 && <details className="imp"><summary>À consolider ({aConsolider.length})</summary><ul className="liste">{aConsolider.map(x => <Ligne key={x.k} x={x} />)}</ul></details>}
      {peu > 0 && <p className="vide">{peu} compétence{peu > 1 ? "s" : ""} avec moins de {MIN} exercices corrigés : pas encore classée{peu > 1 ? "s" : ""}.</p>}
    </div>
  );
}
