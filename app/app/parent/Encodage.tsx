"use client";
import { useEffect, useState } from "react";
import Accueil from "../Accueil";

const TYPE: Record<string, string> = { PHONO: "mots dictés", "P-DICT": "dictée", "R-QCM": "choix", "R-ID": "trouver le verbe", "C-TROU": "à compléter", "C-TAB": "conjugaison", "P-REEC": "transformer" };

// Dictée : le texte avec les mots notés cliquables (toucher = erreur)
function segments(texte: string, items: any[]) {
  const spans: { a: number; z: number; it: any }[] = [];
  for (const it of items) {
    const re = new RegExp("(?<![\\p{L}\\p{N}_'’])" + it.cible.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}_])", "gu");
    const occ = [...texte.matchAll(re)];
    const m = occ[(it.occurrence ?? 1) - 1];
    if (m && m.index !== undefined) spans.push({ a: m.index, z: m.index + m[0].length, it });
  }
  spans.sort((x, y) => x.a - y.a);
  const out: any[] = []; let pos = 0;
  for (const s of spans) { if (s.a < pos) continue; if (s.a > pos) out.push({ t: texte.slice(pos, s.a) }); out.push({ t: texte.slice(s.a, s.z), it: s.it }); pos = s.z; }
  if (pos < texte.length) out.push({ t: texte.slice(pos) });
  return out;
}

function reponse(it: any): string {
  if (it.type === "R-QCM") return `${it.lettre}) ${it.reponses[0]}`;
  if (it.type === "C-TAB") return `${it.personne === "je" && /^[aeéèêiouh]/i.test(it.reponses[0]) ? "j’" : it.personne} ${it.reponses[0]}`;
  if (it.type === "PHONO") return it.cible;
  return it.reponses.join(" / ");
}

export default function Encodage() {
  const [data, setData] = useState<any>(null);
  const [res, setRes] = useState<any>({ items: {}, jours: {} });
  const [enf, setEnf] = useState<any>({});
  const [cur, setCur] = useState<number | null>(null); // null = vue d'ensemble
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  useEffect(() => { fetch("/api/parent/jour").then(r => r.json()).then(d => { setData(d.semaine); setRes(d.res); setEnf(d.enf ?? {}); }); }, []);
  if (!data) return <main className="wrap"><p className="sub" style={{ marginTop: 40 }}>Chargement…</p></main>;

  const faite = (n: number) => !!res.jours[n]?.faite;
  const ids = (j: any) => j.blocs.flatMap((b: any) => b.items.map((it: any) => it.id));
  const nbErr = (j: any) => ids(j).filter((id: string) => res.items[id]?.etat === "faux").length;
  const nbTot = (j: any) => ids(j).length;
  const tous = data.jours.every((j: any) => faite(j.jour));
  const post = (b: any) => fetch("/api/parent/resultat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });

  function basculer(id: string, n: number) {
    const r = res.items[id] ?? {};
    const etat = r.etat === "faux" ? (faite(n) ? "juste" : null) : "faux";
    setRes((s: any) => ({ ...s, items: { ...s.items, [id]: { ...r, etat: etat ?? undefined } } }));
    post({ id, etat });
  }
  function ecrit(id: string, v: string) { setRes((s: any) => ({ ...s, items: { ...s.items, [id]: { ...s.items[id], ecrit: v } } })); post({ id, etat: "faux", ecrit: v }); }
  async function terminer(j: any) {
    await post({ terminer: j.jour });
    const items = { ...res.items };
    ids(j).forEach((id: string) => { if (items[id]?.etat !== "faux") items[id] = { ...items[id], etat: "juste" }; });
    setRes({ items, jours: { ...res.jours, [j.jour]: { faite: true } } });
    setCur(null); window.scrollTo({ top: 0 });
  }
  async function importer(f: File | undefined) {
    if (!f) return;
    try {
      const r = await fetch("/api/parent/import", { method: "POST", headers: { "content-type": "application/json" }, body: await f.text() });
      const j = await r.json();
      setMsg(j.ok ? { ok: true, t: `Semaine ${j.semaine} importée (${j.items} exercices). Rechargez la page.` } : { ok: false, t: "Import refusé : " + (j.erreurs ?? [j.erreur]).join(" ; ") });
    } catch { setMsg({ ok: false, t: "Fichier illisible." }); }
  }

  /* ---------- VUE D'ENSEMBLE ---------- */
  if (cur === null) {
    const prochain = data.jours.find((j: any) => !faite(j.jour));
    return (
      <>
        <main className="wrap">
          <div className="top"><h1>Semaine<small>{data.titre}</small></h1><Accueil /></div>
          <p className="sub">Touchez un jour pour corriger.</p>
          {msg && <div className={"msg " + (msg.ok ? "ok" : "ko")} role="status">{msg.t}</div>}
          <div className="jours-liste">
            {data.jours.map((j: any) => {
              const f = faite(j.jour), e = nbErr(j);
              return (
                <button key={j.jour} className={"jcard" + (f ? " ok" : "") + (prochain?.jour === j.jour ? " next" : "")} onClick={() => { setCur(j.jour); window.scrollTo({ top: 0 }); }}>
                  <i>{f ? "✓" : j.jour}</i>
                  <span className="jc-t"><b>{j.titre}</b>
                    <span className="jc-p">{j.blocs.map((b: any) => <em key={b.id}>{b.titre} <u>{b.items.length}</u></em>)}</span>
                  </span>
                  <span className="jc-s">{f ? `${nbErr(j)} erreur${nbErr(j) > 1 ? "s" : ""}` : enf[j.jour] ? "fini par l’enfant" : ""}</span>
                </button>
              );
            })}
          </div>
          <details className="imp"><summary>Importer la semaine suivante</summary>
            <p>Fichier produit par Claude (items.json).</p>
            <input type="file" accept="application/json" onChange={e => importer(e.target.files?.[0])} />
          </details>
        </main>
        {tous && <div className="barre"><div className="wrap"><a className="btn go" href="/api/parent/export" download>Exporter les résultats</a></div></div>}
      </>
    );
  }

  /* ---------- CORRECTION D'UN JOUR ---------- */
  const jour = data.jours.find((x: any) => x.jour === cur);
  const fin = faite(cur);
  return (
    <>
      <main className="wrap">
        <div className="top"><button className="nav" aria-label="Retour à la semaine" onClick={() => { setCur(null); window.scrollTo({ top: 0 }); }}>‹</button><h1>Jour {cur}<small>{nbErr(jour)} erreur{nbErr(jour) > 1 ? "s" : ""}</small></h1><Accueil /></div>
        <p className="hint">Touchez ce qui est <b>faux</b> sur la feuille de l’enfant. Le reste est compté juste.</p>
        {(jour.consignes_parent ?? []).length > 0 && <details className="imp" style={{ margin: "0 0 4px" }}><summary>Consignes pour l’adulte</summary>{jour.consignes_parent.map((c: string, i: number) => <p key={i} style={{ margin: "6px 0" }}>{c}</p>)}</details>}
        {jour.blocs.map((b: any) => (
          <section key={b.id}>
            <div className="bt">{b.titre}<small>{TYPE[b.type]}</small></div>
            {b.consigne_parent && <p className="hint">{b.consigne_parent}</p>}
            {b.type === "P-DICT" ? (
              <>
                <p className="dictee">
                  {segments(b.texte, b.items).map((s: any, k: number) => s.it
                    ? <button key={k} type="button" className={"mot" + (res.items[s.it.id]?.etat === "faux" ? " err" : "")} aria-pressed={res.items[s.it.id]?.etat === "faux"} onClick={() => basculer(s.it.id, cur)}>{s.t}</button>
                    : <span key={k}>{s.t}</span>)}
                </p>
                {b.items.filter((it: any) => res.items[it.id]?.etat === "faux").map((it: any) => (
                  <div className="ecrit-l" key={it.id}><span>{it.cible} →</span><input placeholder="il a écrit (facultatif)" defaultValue={res.items[it.id]?.ecrit ?? ""} onBlur={e => ecrit(it.id, e.target.value.trim())} /></div>
                ))}
              </>
            ) : b.type === "P-REEC" ? (
              b.phrases.map((p: any, i: number) => (
                <div className="reec" key={p.id}>
                  <p><b>{i + 1}.</b> {p.reponse}</p>
                  <div className="chips">{b.items.filter((it: any) => it.phrase === p.id).map((it: any) => (
                    <button key={it.id} className={"chip" + (res.items[it.id]?.etat === "faux" ? " err" : "")} onClick={() => basculer(it.id, cur)}>{it.cible}</button>
                  ))}</div>
                  {b.items.filter((it: any) => it.phrase === p.id && res.items[it.id]?.etat === "faux").map((it: any) => (
                    <div className="ecrit-l" key={it.id}><span>{it.cible} →</span><input placeholder="il a écrit (facultatif)" defaultValue={res.items[it.id]?.ecrit ?? ""} onBlur={e => ecrit(it.id, e.target.value.trim())} /></div>
                  ))}
                </div>
              ))
            ) : (
              <div className="chips grille">
                {b.items.map((it: any, i: number) => {
                  const rep = reponse(it);
                  return (
                    <button key={it.id} type="button" className={"chip" + (rep.length > 16 ? " long" : "") + (res.items[it.id]?.etat === "faux" ? " err" : "")} aria-pressed={res.items[it.id]?.etat === "faux"} onClick={() => basculer(it.id, cur)}>
                      <i>{i + 1}</i>{rep}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </main>
      <div className="barre"><div className="wrap">
        {fin ? <button className="btn ghost" onClick={() => { setCur(null); window.scrollTo({ top: 0 }); }}>Retour à la semaine</button>
          : <button className="btn go" onClick={() => terminer(jour)}>Terminer le jour {cur}</button>}
      </div></div>
    </>
  );
}
