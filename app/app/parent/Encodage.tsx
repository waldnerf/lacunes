"use client";
import { useEffect, useState } from "react";

const TL: Record<string, string> = { present: "présent", imparfait: "imparfait", futur: "futur simple", conditionnel: "conditionnel", passe_compose: "passé composé", futur_proche: "futur proche", imperatif: "impératif" };

function Libelle({ it }: { it: any }) {
  const rep = (s: string) => <span className="rep">{s}</span>;
  if (it.type === "P-DICT") return <span>dictée : {rep(it.cible)}</span>;
  if (it.type === "PHONO") return <span>mot lu : {rep(it.cible)}</span>;
  if (it.type === "P-REEC") return <span>transformation : {rep(it.cible)}</span>;
  if (it.type === "C-TAB") return <span>{it.verbe} · {TL[it.temps]} · {it.personne} → {rep(it.reponses[0])}</span>;
  const e = (it.enonce || "").replace(/\*\*/g, "").replace("{}", "…").replace("___", "…");
  const r = it.type === "R-QCM" ? `${it.lettre}) ${it.reponses[0]}` : it.reponses.join(" / ");
  return <span>{e} → {rep(r)}</span>;
}

export default function Encodage() {
  const [data, setData] = useState<any>(null);
  const [res, setRes] = useState<any>({ items: {}, jours: {} });
  const [enf, setEnf] = useState<any>({});
  const [cur, setCur] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  useEffect(() => {
    fetch("/api/parent/jour").then(r => r.json()).then(d => {
      setData(d.semaine); setRes(d.res); setEnf(d.enf ?? {});
      const j = d.semaine.jours.find((x: any) => !d.res.jours[x.jour]?.faite);
      setCur((j ?? d.semaine.jours[d.semaine.jours.length - 1]).jour);
    });
  }, []);
  if (!data || cur === null) return <main className="wrap"><p className="sub" style={{ marginTop: 40 }}>Chargement…</p></main>;

  const jour = data.jours.find((x: any) => x.jour === cur);
  const faite = (n: number) => !!res.jours[n]?.faite;
  const tous = data.jours.every((j: any) => faite(j.jour));
  const post = (b: any) => fetch("/api/parent/resultat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });

  function basculer(id: string) {
    const r = res.items[id] ?? {};
    const etat = r.etat === "faux" ? (faite(cur!) ? "juste" : null) : "faux";
    setRes((s: any) => ({ ...s, items: { ...s.items, [id]: { ...r, etat: etat ?? undefined } } }));
    post({ id, etat });
  }
  function ecrit(id: string, v: string) {
    setRes((s: any) => ({ ...s, items: { ...s.items, [id]: { ...s.items[id], ecrit: v } } }));
    post({ id, etat: "faux", ecrit: v });
  }
  async function terminer() {
    await post({ terminer: cur });
    const items = { ...res.items };
    jour.blocs.forEach((b: any) => b.items.forEach((it: any) => { if (items[it.id]?.etat !== "faux") items[it.id] = { ...items[it.id], etat: "juste" }; }));
    const nj = { ...res.jours, [cur!]: { faite: true } };
    setRes({ items, jours: nj });
    const suiv = data.jours.find((x: any) => !nj[x.jour]?.faite);
    setCur(suiv ? suiv.jour : cur); window.scrollTo({ top: 0 });
  }
  async function importer(f: File | undefined) {
    if (!f) return;
    try {
      const r = await fetch("/api/parent/import", { method: "POST", headers: { "content-type": "application/json" }, body: await f.text() });
      const j = await r.json();
      setMsg(j.ok ? { ok: true, t: `Semaine ${j.semaine} importée (${j.items} items). Rechargez la page.` } : { ok: false, t: "Import refusé : " + (j.erreurs ?? [j.erreur]).join(" ; ") });
    } catch { setMsg({ ok: false, t: "Fichier illisible." }); }
  }

  return (
    <>
      <main className="wrap">
        <div className="top">
          <button className="nav" aria-label="Jour précédent" disabled={cur <= 1} onClick={() => setCur(cur - 1)} style={{ background: "none", cursor: "pointer" }}>‹</button>
          <h1>Jour {cur}<small>sur {data.jours.length}</small></h1>
          <button className="nav" aria-label="Jour suivant" disabled={cur >= data.jours.length} onClick={() => setCur(cur + 1)} style={{ background: "none", cursor: "pointer" }}>›</button>
        </div>
        <p className="hint">{jour.titre}. Touchez les erreurs de l’enfant : le reste est compté juste.{enf[cur] && " L’enfant a indiqué avoir fini."}</p>
        {msg && <div className={"msg " + (msg.ok ? "ok" : "ko")} role="status">{msg.t}</div>}
        {(jour.consignes_parent ?? []).length > 0 && <div className="dicte"><small>Pour l’adulte</small>{jour.consignes_parent.map((c: string, i: number) => <div key={i}>{c}</div>)}</div>}
        {jour.blocs.map((b: any) => (
          <section key={b.id}>
            <div className="bt">{b.titre}</div>
            {b.consigne_parent && <p className="hint">{b.consigne_parent}</p>}
            {b.texte && <div className="dicte"><small>À dicter</small>{b.texte}</div>}
            {b.items.map((it: any) => {
              const r = res.items[it.id] ?? {};
              const p = it.format === "P" && it.type !== "PHONO";
              return (
                <div className={"it" + (r.etat === "faux" ? " err" : "")} key={it.id}>
                  <button className="row" type="button" aria-pressed={r.etat === "faux"} onClick={() => basculer(it.id)}>
                    <Libelle it={it} /><span className="tag">{r.etat === "faux" ? "erreur" : " "}</span>
                  </button>
                  {p && <div className="ecrit"><input placeholder="Ce qu’il a écrit (facultatif)" defaultValue={r.ecrit ?? ""} onBlur={e => ecrit(it.id, e.target.value.trim())} /></div>}
                </div>
              );
            })}
          </section>
        ))}
        <details className="imp"><summary>Importer la semaine suivante</summary>
          <p>Fichier produit par Claude (items.json).</p>
          <input type="file" accept="application/json" onChange={e => importer(e.target.files?.[0])} />
        </details>
      </main>
      <div className="barre"><div className="wrap">
        {tous ? <a className="btn go" href="/api/parent/export" download>Exporter les résultats</a>
          : faite(cur) ? <button className="btn" onClick={() => { const s = data.jours.find((x: any) => !faite(x.jour)); if (s) setCur(s.jour); window.scrollTo({ top: 0 }); }}>Jour suivant</button>
          : <button className="btn" onClick={terminer}>Terminer le jour {cur}</button>}
      </div></div>
    </>
  );
}
