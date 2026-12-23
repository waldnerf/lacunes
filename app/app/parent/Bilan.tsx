"use client";
import { useMemo, useState } from "react";
import { Phrase } from "./Phrase";
// Bilan calculé en direct à partir des corrections, avec exploration par niveaux : branche › thème › sous-thème › exercices.
// Les nœuds « pas encore vu en classe » (referentiel/perimetre.json) ne sont pas notés.
const SEUIL_LACUNE = 0.6, SEUIL_FORT = 0.85, MIN = 2;
type Stat = { j: number; n: number };
const pct = (s: Stat) => (s.n ? s.j / s.n : 0);
const P = (x: number) => Math.round(100 * x) + " %";
const FMT: Record<string, string> = { R: "Choisir", C: "Compléter", P: "Écrire" };
const statut = (s: Stat) => (s.n < MIN ? "peu" : pct(s) >= SEUIL_FORT ? "fort" : pct(s) < SEUIL_LACUNE ? "lacune" : "moyen");
const ETIQ: Record<string, string> = { fort: "Point fort", lacune: "Lacune", moyen: "À consolider", peu: "Peu de données" };

// mots ratés de toute la semaine : on prend chaque erreur une seule fois, à sa branche d origine
function racinesMots(M: any, taxo: any[]) { return taxo.filter(n => !n.parent).flatMap(n => M.mots[n.id]); }

function Barre({ v }: { v: number }) { return <div className="bar8"><span style={{ width: `${100 * v}%` }} /></div>; }

export default function Bilan({ data, res, comps, taxo, perimetre, noeuds, analyse }: { data: any; res: any; comps: any; taxo: any[]; perimetre: any; noeuds: Record<string, string>; analyse: any }) {
  const [chemin, setChemin] = useState<string[]>([]);          // pile de nœuds ouverts
  const courant = chemin.length ? chemin[chemin.length - 1] : null;

  const M = useMemo(() => {
    const actif = new Set<string>(Object.entries(comps.competences).filter(([, c]: any) => perimetre.actif.includes(c.periode)).map(([k]) => k));
    (perimetre.forcees_actives ?? []).forEach((k: string) => actif.add(k)); (perimetre.verrouillees ?? []).forEach((k: string) => actif.delete(k));
    const parDefaut: Record<string, string> = {}; taxo.forEach(n => (n.competences ?? []).forEach((c: string) => (parDefaut[c] = n.id)));
    const pere: Record<string, string | null> = {}; taxo.forEach(n => (pere[n.id] = n.parent));
    const fils: Record<string, any[]> = {}; taxo.forEach(n => (fils[n.parent ?? "_"] ||= []).push(n));
    const stat: Record<string, Stat> = {}, fmt: Record<string, Record<string, Stat>> = {}, liste: Record<string, any[]> = {};
    taxo.forEach(n => { stat[n.id] = { j: 0, n: 0 }; fmt[n.id] = {}; liste[n.id] = []; });
    const tot: Stat = { j: 0, n: 0 }; let nbItems = 0;
    const mots: Record<string, any[]> = {}; taxo.forEach(n => (mots[n.id] = []));   // mots ratés, mot par mot, par nœud
    data.jours.forEach((j: any) => j.blocs.forEach((b: any) => b.items.forEach((it: any) => {
      nbItems++;
      const f = noeuds[it.id] ?? it.noeud ?? parDefaut[it.competence];
      const e = res.items[it.id]?.etat;
      if (!f) return;
      const rec = { it, jour: j.jour, etat: e === "juste" || e === "faux" ? e : null };
      for (let k: string | null = f; k; k = pere[k]) {
        liste[k].push(rec);
        if (rec.etat) { stat[k].n++; if (e === "juste") stat[k].j++; const m = (fmt[k][it.format] ||= { j: 0, n: 0 }); m.n++; if (e === "juste") m.j++; }
      }
      if (rec.etat) { tot.n++; if (e === "juste") tot.j++; }
    })));
    // erreurs mot par mot : tout mot marqué faux dans une dictée ou une réécriture, ciblé ou non
    const motDe = (it: any) => String(it.cible ?? it.reponses?.[0] ?? "");
    data.jours.forEach((j: any) => j.blocs.forEach((b: any) => b.items.forEach((it: any) => {
      if ((b.type !== "P-DICT" && b.type !== "P-REEC") || res.items[it.id]?.etat !== "faux") return;
      const f = noeuds[it.id] ?? it.noeud ?? parDefaut[it.competence]; if (!f) return;
      for (let k: string | null = f; k; k = pere[k]) mots[k].push({ mot: motDe(it), ecrit: res.items[it.id]?.ecrit, jour: j.jour, noeud: f, libre: false });
    })));
    Object.entries<any>(res.items).forEach(([k, r]) => {
      if (!k.startsWith("L:") || r.etat !== "faux") return;
      const f = pere["L.DICT"] !== undefined ? "L.DICT" : null, jour = Number(k.split(":")[1]);
      if (!f) return;
      const rec = { it: { id: k, libre: true, cible: r.mot, enonce: r.ctx, format: "P", competence: "L-USU" }, jour, etat: "faux" };
      for (let n: string | null = f; n; n = pere[n]) {
        liste[n].push(rec); stat[n].n++; const m = (fmt[n]["P"] ||= { j: 0, n: 0 }); m.n++;
        mots[n].push({ mot: r.mot, ecrit: r.ecrit, jour, noeud: f, libre: true });
      }
      tot.n++;
    });
    const vu = (id: string): boolean => { const n = taxo.find(x => x.id === id); return [...(n.competences ?? []), ...(n.via ?? [])].some((c: string) => actif.has(c)) || (fils[id] ?? []).some(x => vu(x.id)); };
    const nv: Record<string, boolean> = {}; taxo.forEach(n => (nv[n.id] = vu(n.id)));
    return { fils, stat, fmt, liste, tot, nbItems, nv, mots };
  }, [data, res, comps, taxo, perimetre, noeuds]);

  const nom = (id: string) => taxo.find(n => n.id === id)?.nom ?? id;
  const noeud = courant ? taxo.find(n => n.id === courant) : null;
  const enfants = (M.fils[courant ?? "_"] ?? []).filter(n => M.nv[n.id]);
  const aVenir = (M.fils[courant ?? "_"] ?? []).filter(n => !M.nv[n.id]);
  const feuille = !!noeud && enfants.length === 0;

  // points forts et lacunes : feuilles vues en classe, au moins MIN exercices corrigés
  const feuilles = taxo.filter(n => !(M.fils[n.id] ?? []).length && M.nv[n.id]).map(n => ({ n, s: M.stat[n.id] })).filter(x => x.s.n >= MIN);
  const forts = feuilles.filter(x => statut(x.s) === "fort").sort((a, b) => pct(b.s) - pct(a.s) || b.s.n - a.s.n).slice(0, 5);
  const lacunes = feuilles.filter(x => statut(x.s) === "lacune").sort((a, b) => pct(a.s) - pct(b.s) || b.s.n - a.s.n).slice(0, 6);
  const racine = (id: string): string[] => { const o: string[] = []; for (let k: string | null = id; k; k = taxo.find(n => n.id === k)?.parent ?? null) o.unshift(k); return o; };

  if (M.tot.n === 0) return <p className="sub" style={{ marginTop: 24 }}>Le bilan apparaît dès qu’une activité est corrigée.</p>;

  const Carte = ({ n }: { n: any }) => {
    const s = M.stat[n.id], st = statut(s);
    return (
      <button className={"nd " + st} onClick={() => { setChemin([...chemin, n.id]); window.scrollTo({ top: 0 }); }}>
        <span className="nd-t"><b>{n.nom}</b><em>{s.n ? `${s.j}/${s.n}` : "pas encore corrigé"}</em></span>
        <span className="nd-p">{s.n ? P(pct(s)) : "–"}</span>
        {s.n > 0 && <span className="nd-b"><Barre v={pct(s)} /></span>}
        <span className={"tag " + st}>{s.n ? ETIQ[st] : ""}</span>
      </button>
    );
  };

  const sNoeud = courant ? M.stat[courant] : M.tot;
  const fm = courant ? M.fmt[courant] : (() => { const o: Record<string, Stat> = {}; taxo.filter(n => !n.parent).forEach(n => Object.entries(M.fmt[n.id]).forEach(([k, v]) => { const x = (o[k] ||= { j: 0, n: 0 }); x.j += v.j; x.n += v.n; })); return o; })();
  const note = courant && analyse?.noeuds?.[courant];

  return (
    <div className="bilan">
      {chemin.length > 0 && (
        <div className="fil">
          <button onClick={() => setChemin([])}>Bilan</button>
          {chemin.map((id, i) => <span key={id}> › <button onClick={() => setChemin(chemin.slice(0, i + 1))}>{nom(id)}</button></span>)}
        </div>
      )}

      <div className="score">
        <small>{noeud ? noeud.nom : "Score total"}</small>
        <b>{sNoeud.n ? P(pct(sNoeud)) : "–"}</b>
        <span>{sNoeud.j} réussis sur {sNoeud.n} exercices corrigés{!courant ? ` (sur ${M.nbItems})` : ""}</span>
        <Barre v={pct(sNoeud)} />
        <p className="fmt">{["R", "C", "P"].filter(f => fm[f]?.n).map(f => <span key={f}>{FMT[f]} <b>{P(pct(fm[f]))}</b></span>)}</p>
      </div>

      {!courant && analyse && (
        <div className="analyse">
          <small>Analyse de la semaine{analyse.genere_le ? ` · ${analyse.genere_le}` : ""}</small>
          <p>{analyse.resume}</p>
          {analyse.plan?.focus?.length > 0 && <p><b>À travailler ensuite :</b> {analyse.plan.focus.map((id: string) => nom(id)).join(", ")}{analyse.plan.notes ? ` — ${analyse.plan.notes}` : ""}</p>}
          {(analyse.alertes ?? []).map((a: string, i: number) => <p key={i} className="alerte">{a}</p>)}
        </div>
      )}
      {note && <div className="analyse"><small>Analyse Claude</small><p>{note.commentaire}</p>{note.action && <p><b>Action :</b> {note.action}</p>}</div>}

      {!courant && (forts.length > 0 || lacunes.length > 0) && <>
        <h2>Points forts</h2>
        {forts.length ? <ul className="liste">{forts.map(x => <li key={x.n.id}><button onClick={() => setChemin(racine(x.n.id))}>{x.n.nom}<em>{nom(x.n.parent)}</em></button><b>{P(pct(x.s))}</b><em>{x.s.j}/{x.s.n}</em></li>)}</ul> : <p className="vide">Pas encore de point fort (au moins {MIN} exercices et {P(SEUIL_FORT)}).</p>}
        <h2>Lacunes</h2>
        {lacunes.length ? <ul className="liste">{lacunes.map(x => <li key={x.n.id}><button onClick={() => setChemin(racine(x.n.id))}>{x.n.nom}<em>{nom(x.n.parent)}</em><em className="mots-l">{[...new Set(M.mots[x.n.id].map((m: any) => m.mot))].slice(0, 5).join(", ")}</em></button><b>{P(pct(x.s))}</b><em>{x.s.j}/{x.s.n}</em></li>)}</ul> : <p className="vide">Aucune lacune pour l’instant (moins de {P(SEUIL_LACUNE)}).</p>}
      </>}

      {(() => {
        const L: any[] = courant ? M.mots[courant] : racinesMots(M, taxo);
        if (!L.length) return null;
        const par: Record<string, any> = {};
        L.forEach(m => { const c = (par[m.mot.toLowerCase()] ||= { mot: m.mot, n: 0, ecrits: new Set<string>(), noeud: m.noeud, jours: new Set<number>() }); c.n++; if (m.ecrit) c.ecrits.add(m.ecrit); c.jours.add(m.jour); });
        const T = Object.values(par).sort((a: any, b: any) => b.n - a.n || a.mot.localeCompare(b.mot));
        return <>
          <h2>Erreurs mot par mot ({L.length})</h2>
          <p className="sub">Chaque mot marqué faux à la correction, avec ce que l’enfant a écrit quand c’est noté. Le bilan se base sur ces mots.</p>
          <ul className="liste mots-liste">{T.slice(0, 40).map((c: any) => <li key={c.mot}><button onClick={() => setChemin(racine(c.noeud))}><b>{c.mot}</b>{c.ecrits.size > 0 && <em>écrit : {[...c.ecrits].join(", ")}</em>}<em>{nom(c.noeud)} · jour {[...c.jours].join(", ")}</em></button>{c.n > 1 && <b>×{c.n}</b>}</li>)}</ul>
        </>;
      })()}
      {!feuille && <><h2>{courant ? "Détail" : "Explorer par branche"}</h2><div className="nds">{enfants.map(n => <Carte key={n.id} n={n} />)}</div></>}

      {feuille && <>
        <h2>Exercices</h2>
        <div className="lignes">
          {M.liste[courant!].map((r: any, i: number) => (
            <div key={r.it.id} className={"ligne fixe" + (r.etat === "faux" ? " err" : "")}>
              <i>J{r.jour}</i><span className="tx">{r.it.libre ? <><b>{r.it.cible}</b> <small>{r.it.enonce}</small></> : <Phrase it={r.it} />}</span>
              <span className="etat">{r.etat === "juste" ? "✓" : r.etat === "faux" ? "✕" : "–"}</span>
            </div>
          ))}
        </div>
      </>}

      {aVenir.length > 0 && <details className="imp"><summary>Pas encore vu en classe ({aVenir.length})</summary><ul className="liste">{aVenir.map(n => <li key={n.id} className="gris"><span>{n.nom}</span><em>non évalué</em></li>)}</ul></details>}
    </div>
  );
}
