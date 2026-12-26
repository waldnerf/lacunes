"use client";
import { useEffect, useState } from "react";
import Bilan from "./Bilan";
import { Phrase } from "./Phrase";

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



// Tous les mots d un texte (hors mots ciblés déjà cliquables) : chaque mot peut être marqué faux
function decoupe(t: string) {
  const out: { t: string; off?: number }[] = []; let pos = 0;
  for (const m of t.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)) {
    const a = m.index ?? 0;
    if (a > pos) out.push({ t: t.slice(pos, a) });
    out.push({ t: m[0], off: a }); pos = a + m[0].length;
  }
  if (pos < t.length) out.push({ t: t.slice(pos) });
  return out;
}
const phraseDe = (texte: string, off: number) => { let a = 0; for (const p of texte.split(/(?<=[.!?…])\s+/)) { const i = texte.indexOf(p, a); if (off >= i && off < i + p.length) return p; a = i + p.length; } return texte; };

// même découpage que côté enfant : une série par verbe, une dictée = un exercice
const nbEx = (b: any): number => (b.type === "P-REEC" ? b.phrases.length : b.type === "PHONO" || b.type === "P-DICT" ? 1 : b.type === "C-TAB" && b.items.some((it: any) => it.groupe) ? new Set(b.items.map((it: any) => it.verbe + "|" + it.temps)).size : b.items.length);

export default function Encodage({ init, enfant = false, suivant }: { init: { jour: number; bloc: string } | null; enfant?: boolean; suivant?: string }) {
  const [data, setData] = useState<any>(null);
  const [res, setRes] = useState<any>({ items: {}, jours: {}, blocs: {} });
  const [enf, setEnf] = useState<any>({});
  const [comps, setComps] = useState<any>(null);
  const [ext, setExt] = useState<any>({});
  const [onglet, setOnglet] = useState<"corriger" | "bilan">("corriger");
  const [cur, setCur] = useState<number | null>(init?.jour ?? null); // null = vue d'ensemble
  const [focus, setFocus] = useState<string | null>(init?.bloc ?? null); // une seule activité à corriger (lien depuis l'enfant)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  const [erreur, setErreur] = useState<string | null>(null);
  useEffect(() => { fetch(enfant ? `/api/enfant/correction?jour=${init?.jour}&bloc=${init?.bloc}` : "/api/parent/jour").then(async r => { const d = await r.json(); if (!r.ok) { setErreur(d.erreur ?? "erreur"); return; } setData(d.semaine); setRes(d.res); setEnf(d.enf ?? {}); setComps(d.comps ?? null); setExt({ taxo: d.taxo, perimetre: d.perimetre, noeuds: d.noeuds ?? {}, analyse: d.analyse ?? null }); }); }, []);
  if (erreur) return <main className="wrap"><p className="sub" style={{ marginTop: 40 }}>{enfant ? "Termine d’abord cette activité pour pouvoir la corriger." : "Accès refusé."}</p><a className="btn ghost" style={{ display: "flex", alignItems: "center", justifyContent: "center" }} href={enfant ? `/enfant/jour/${init?.jour}` : "/parent"}>Retour</a></main>;
  if (!data) return <main className="wrap"><p className="sub" style={{ marginTop: 40 }}>Chargement…</p></main>;

  const faite = (n: number) => !!res.jours[n]?.faite;
  const valide = (n: number, b: string) => !!res.blocs?.[n + ":" + b] || faite(n);
  const ids = (j: any) => j.blocs.flatMap((b: any) => b.items.map((it: any) => it.id));
  const nbErr = (j: any) => ids(j).filter((id: string) => res.items[id]?.etat === "faux").length + Object.entries<any>(res.items).filter(([k, r]) => k.startsWith(`L:${j.jour}:`) && r.etat === "faux").length;
  const nbTot = (j: any) => ids(j).length;
  const tous = data.jours.every((j: any) => faite(j.jour));
  const post = (b: any) => fetch(enfant ? "/api/enfant/correction" : "/api/parent/resultat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(enfant ? { ...b, jour: init?.jour, bloc: init?.bloc } : b) });

  function basculer(id: string, n: number, bid: string) {
    const r = res.items[id] ?? {};
    const etat = r.etat === "faux" ? (valide(n, bid) ? "juste" : null) : "faux";
    setRes((s: any) => ({ ...s, items: { ...s.items, [id]: { ...r, etat: etat ?? undefined } } }));
    post({ id, etat });
  }
  const idL = (n: number, bid: string, k: string | number) => `L:${n}:${bid}:${k}`;
  const libresDe = (n: number, bid?: string) => Object.entries<any>(res.items).filter(([k, r]) => k.startsWith(bid ? `L:${n}:${bid}:` : `L:${n}:`) && r.etat === "faux");
  function basculerLibre(id: string, mot: string, ctx: string) {
    const r = res.items[id];
    if (r?.etat === "faux") {
      setRes((s: any) => { const it = { ...s.items }; delete it[id]; return { ...s, items: it }; });
      post({ id, etat: null });
    } else {
      setRes((s: any) => ({ ...s, items: { ...s.items, [id]: { etat: "faux", mot, ctx } } }));
      post({ id, etat: "faux", mot, ctx });
    }
  }
  function ecrit(id: string, v: string) { setRes((s: any) => ({ ...s, items: { ...s.items, [id]: { ...s.items[id], ecrit: v } } })); post({ id, etat: "faux", ecrit: v }); }
  async function valider(j: any, b: any) {
    await post({ valider: { jour: j.jour, bloc: b.id } });
    const items = { ...res.items };
    b.items.forEach((it: any) => { if (items[it.id]?.etat !== "faux") items[it.id] = { ...items[it.id], etat: "juste" }; });
    const blocs = { ...(res.blocs ?? {}), [j.jour + ":" + b.id]: true };
    const toutBon = j.blocs.every((x: any) => blocs[j.jour + ":" + x.id]);
    setRes({ ...res, items, blocs, jours: toutBon ? { ...res.jours, [j.jour]: { faite: true } } : res.jours });
    window.scrollTo({ top: 0 });
  }
  async function terminer(j: any) {
    await post({ terminer: j.jour });
    const items = { ...res.items };
    ids(j).forEach((id: string) => { if (items[id]?.etat !== "faux") items[id] = { ...items[id], etat: "juste" }; });
    const blocs = { ...(res.blocs ?? {}) }; j.blocs.forEach((x: any) => { blocs[j.jour + ":" + x.id] = true; });
    setRes({ items, blocs, jours: { ...res.jours, [j.jour]: { faite: true } } });
    setFocus(null); setCur(null); window.scrollTo({ top: 0 });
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
          <div className="top"><h1>Semaine<small>{data.titre}</small></h1></div>
          {!enfant && comps && <div className="onglets"><button className={onglet === "corriger" ? "on" : ""} onClick={() => setOnglet("corriger")}>Corriger</button><button className={onglet === "bilan" ? "on" : ""} onClick={() => setOnglet("bilan")}>Bilan</button></div>}
          {onglet === "bilan" && comps ? <Bilan data={data} res={res} comps={comps} taxo={ext.taxo} perimetre={ext.perimetre} noeuds={ext.noeuds} analyse={ext.analyse} /> : <>
          <p className="sub">Touchez un jour pour corriger. <a href="/suivi">Voir le suivi de toutes les semaines</a></p>
          {msg && <div className={"msg " + (msg.ok ? "ok" : "ko")} role="status">{msg.t}</div>}
          <div className="jours-liste">
            {data.jours.map((j: any) => {
              const f = faite(j.jour), e = nbErr(j);
              return (
                <button key={j.jour} className={"jcard" + (f ? " ok" : "") + (prochain?.jour === j.jour ? " next" : "")} onClick={() => { setFocus(null); setCur(j.jour); window.scrollTo({ top: 0 }); }}>
                  <i>{f ? "✓" : j.jour}</i>
                  <span className="jc-t"><b>{j.titre}</b>
                    <span className="jc-p">{j.blocs.map((b: any) => <em key={b.id}>{valide(j.jour, b.id) ? "✓ " : ""}{b.titre} <u>{b.items.length}</u></em>)}</span>
                  </span>
                  <span className="jc-s">{f ? `${nbErr(j)} erreur${nbErr(j) > 1 ? "s" : ""}` : enf[j.jour] ? "fini par l’enfant" : ""}</span>
                </button>
              );
            })}
          </div>
          <details className="imp"><summary>Importer l’analyse de la semaine (Claude)</summary>
            <p>Fichier analyse.json produit par le skill grade-learning-progress.</p>
            <input type="file" accept="application/json" onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { const r = await fetch("/api/parent/analyse", { method: "POST", headers: { "content-type": "application/json" }, body: await f.text() }); const j = await r.json(); setMsg(j.ok ? { ok: true, t: "Analyse importée : elle s’affiche dans l’onglet Bilan. Rechargez la page." } : { ok: false, t: "Import refusé : " + (j.erreurs ?? [j.erreur]).join(" ; ") }); } catch { setMsg({ ok: false, t: "Fichier illisible." }); } }} />
          </details>
          <details className="imp"><summary>Importer la semaine suivante</summary>
            <p>Fichier produit par Claude (items.json).</p>
            <input type="file" accept="application/json" onChange={e => importer(e.target.files?.[0])} />
          </details>
          </>}
        </main>
        {tous && <div className="barre"><div className="wrap"><a className="btn go" href="/api/parent/export" download>Exporter les résultats</a></div></div>}
      </>
    );
  }

  /* ---------- CORRECTION D'UN JOUR ---------- */
  const jour = data.jours.find((x: any) => x.jour === cur);
  const fin = faite(cur);
  const affiche = focus ? jour.blocs.filter((b: any) => b.id === focus) : jour.blocs;
  const retour = () => { if (enfant) { window.location.href = `/enfant/jour/${cur}`; return; } setFocus(null); setCur(null); window.scrollTo({ top: 0 }); };
  const blocFocus = focus ? jour.blocs.find((b: any) => b.id === focus) : null;
  const rang = (b: any) => b.rang ?? jour.blocs.findIndex((x: any) => x.id === b.id) + 1, nbB = (b: any) => b.nb ?? jour.blocs.length;
  const debutDe = (b: any): number => b.debut ?? jour.blocs.slice(0, jour.blocs.findIndex((x: any) => x.id === b.id)).reduce((a: number, x: any) => a + nbEx(x), 0);
  const numeros = (b: any) => `n° ${debutDe(b) + 1}${nbEx(b) > 1 ? ` à ${debutDe(b) + nbEx(b)}` : ""}`;
  const errBloc = (b: any) => b.items.filter((it: any) => res.items[it.id]?.etat === "faux").length + libresDe(cur, b.id).length;
  return (
    <>
      <main className="wrap">
        <div className="bandeau corr-bandeau">
          <div className="top"><button className="nav" aria-label="Retour à la semaine" onClick={retour}>‹</button><h1>Correction<small>Jour {cur}{blocFocus ? "" : ` · ${nbErr(jour)} erreur${nbErr(jour) > 1 ? "s" : ""}`}</small></h1></div>
          {blocFocus && (
            <div className="corr-act">
              <span className="k">Activité {rang(blocFocus)} sur {nbB(blocFocus)}</span>
              <b>{blocFocus.titre}</b>
              <span className="m">{numeros(blocFocus)} · {TYPE[blocFocus.type]} · {blocFocus.items.length} à vérifier · {errBloc(blocFocus)} erreur{errBloc(blocFocus) > 1 ? "s" : ""}{valide(cur, blocFocus.id) ? " · corrigé" : ""}</span>
            </div>
          )}
        </div>
        <p className="hint">{enfant ? <>Compare avec ta feuille. Touche ce qui est <b>faux</b>. Le reste est compté juste.</> : <>Touchez ce qui est <b>faux</b> sur la feuille de l’enfant. Le reste est compté juste.</>}</p>
        {(jour.consignes_parent ?? []).length > 0 && <details className="imp" style={{ margin: "0 0 4px" }}><summary>Consignes pour l’adulte</summary>{jour.consignes_parent.map((c: string, i: number) => <p key={i} style={{ margin: "6px 0" }}>{c}</p>)}</details>}
        {affiche.map((b: any) => (
          <section key={b.id}>
            <div className={"bt" + (focus ? " bt-focus" : "")}><span className="k">Activité {rang(b)} sur {nbB(b)}</span>{b.titre}<small>{valide(cur, b.id) ? "✓ corrigé · " : ""}{errBloc(b)} erreur{errBloc(b) > 1 ? "s" : ""} · {TYPE[b.type]} · {numeros(b)}</small></div>
            {b.consigne_parent && <p className="hint">{b.consigne_parent}</p>}
            {b.type === "P-DICT" ? (
              <>
                <p className="dictee">
                  {segments(b.texte, b.items).reduce((acc: { nodes: any[]; pos: number }, s: any, k: number) => {
                    if (s.it) acc.nodes.push(<button key={k} type="button" className={"mot cible" + (res.items[s.it.id]?.etat === "faux" ? " err" : "")} aria-pressed={res.items[s.it.id]?.etat === "faux"} title="Mot ciblé" onClick={() => basculer(s.it.id, cur, b.id)}>{s.t}</button>);
                    else decoupe(s.t).forEach((w, q) => {
                      if (w.off === undefined) { acc.nodes.push(<span key={k + "-" + q}>{w.t}</span>); return; }
                      const off = acc.pos + w.off, id = idL(cur, b.id, off), faux = res.items[id]?.etat === "faux";
                      acc.nodes.push(<button key={k + "-" + q} type="button" className={"mot libre" + (faux ? " err" : "")} aria-pressed={faux} onClick={() => basculerLibre(id, w.t, phraseDe(b.texte, off))}>{w.t}</button>);
                    });
                    acc.pos += s.t.length; return acc;
                  }, { nodes: [], pos: 0 }).nodes}
                </p>
                <p className="hint petit-i">Touche n’importe quel mot faux. Les mots soulignés sont les mots visés par la dictée.</p>
                {b.items.filter((it: any) => res.items[it.id]?.etat === "faux").map((it: any) => (
                  <div className="ecrit-l" key={it.id}><span>{it.cible} →</span><input placeholder="il a écrit (facultatif)" defaultValue={res.items[it.id]?.ecrit ?? ""} onBlur={e => ecrit(it.id, e.target.value.trim())} /></div>
                ))}
                {libresDe(cur, b.id).map(([id, r]: any) => (
                  <div className="ecrit-l" key={id}><span>{r.mot} →</span><input placeholder="il a écrit (facultatif)" defaultValue={r.ecrit ?? ""} onBlur={e => ecrit(id, e.target.value.trim())} /></div>
                ))}
              </>
            ) : b.type === "P-REEC" ? (
              b.phrases.map((p: any, i: number) => (
                <div className="reec" key={p.id}>
                  <p className="reponse-mots"><b>{debutDe(b) + i + 1}.</b> {decoupe(p.reponse).map((w, q) => {
                    if (w.off === undefined) return <span key={q}>{w.t}</span>;
                    const id = idL(cur, b.id, p.id + "." + w.off), faux = res.items[id]?.etat === "faux";
                    return <button key={q} type="button" className={"mot libre" + (faux ? " err" : "")} aria-pressed={faux} onClick={() => basculerLibre(id, w.t, p.reponse)}>{w.t}</button>;
                  })}</p>
                  <div className="chips">{b.items.filter((it: any) => it.phrase === p.id).map((it: any) => (
                    <button key={it.id} className={"chip" + (res.items[it.id]?.etat === "faux" ? " err" : "")} onClick={() => basculer(it.id, cur, b.id)}>{it.cible}</button>
                  ))}</div>
                  {libresDe(cur, b.id).filter(([k]: any) => k.startsWith(idL(cur, b.id, p.id + "."))).map(([id, r]: any) => (
                    <div className="ecrit-l" key={id}><span>{r.mot} →</span><input placeholder="il a écrit (facultatif)" defaultValue={r.ecrit ?? ""} onBlur={e => ecrit(id, e.target.value.trim())} /></div>
                  ))}
                  {b.items.filter((it: any) => it.phrase === p.id && res.items[it.id]?.etat === "faux").map((it: any) => (
                    <div className="ecrit-l" key={it.id}><span>{it.cible} →</span><input placeholder="il a écrit (facultatif)" defaultValue={res.items[it.id]?.ecrit ?? ""} onBlur={e => ecrit(it.id, e.target.value.trim())} /></div>
                  ))}
                </div>
              ))
            ) : b.items.some((it: any) => it.groupe) ? (
              [...new Set<string>(b.items.map((it: any) => it.groupe))].map((g, k) => (
                <div key={g} className="serie">
                  <div className="serie-t"><b>n° {debutDe(b) + k + 1} · {g}</b> <small>présent</small></div>
                  <div className="serie-g">
                    {b.items.filter((it: any) => it.groupe === g).map((it: any) => {
                      const faux = res.items[it.id]?.etat === "faux";
                      return (
                        <button key={it.id} type="button" className={"ligne" + (faux ? " err" : "")} aria-pressed={faux} onClick={() => basculer(it.id, cur, b.id)}>
                          <span className="tx"><Phrase it={{ ...it, verbe: "", temps: "" }} /></span><span className="etat">{faux ? "✕" : ""}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            ) : (
              <div className="lignes">
                {b.items.map((it: any, i: number) => {
                  const faux = res.items[it.id]?.etat === "faux";
                  return (
                    <button key={it.id} type="button" className={"ligne" + (faux ? " err" : "")} aria-pressed={faux} onClick={() => basculer(it.id, cur, b.id)}>
                      <i>{b.type === "PHONO" ? i + 1 : debutDe(b) + i + 1}</i>
                      <span className="tx"><Phrase it={it} /></span>
                      <span className="etat">{it.type === "R-QCM" ? <u>{it.lettre}</u> : null}{faux ? "✕" : ""}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {b.type === "PHONO" && b.items.filter((it: any) => res.items[it.id]?.etat === "faux").map((it: any) => (
              <div className="ecrit-l" key={it.id}><span>{it.cible} →</span><input placeholder="il a écrit (facultatif)" defaultValue={res.items[it.id]?.ecrit ?? ""} onBlur={e => ecrit(it.id, e.target.value.trim())} /></div>
            ))}
            {!focus && !valide(cur, b.id) && <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => valider(jour, b)}>Valider cette activité{errBloc(b) ? ` (${errBloc(b)} erreur${errBloc(b) > 1 ? "s" : ""})` : " : tout est juste"}</button>}
          </section>
        ))}
        {focus && !enfant && <p className="hint" style={{ marginTop: 16 }}><button className="nav" style={{ width: "auto", padding: "0 12px" }} onClick={() => setFocus(null)}>Voir tout le jour {cur}</button></p>}
      </main>
      <div className="barre"><div className="wrap">
        {enfant && suivant && blocFocus && valide(cur, blocFocus.id) ? <a className="btn go lien" href={`/enfant/jour/${cur}/corriger/${suivant}`}>Corriger l’activité suivante</a>
          : fin || (blocFocus && valide(cur, blocFocus.id)) ? <button className="btn ghost" onClick={retour}>{enfant ? "Retour à mes activités" : "Retour à la semaine"}</button>
          : blocFocus ? <button className="btn go" onClick={() => valider(jour, blocFocus)}>Valider : {blocFocus.titre}</button>
          : <button className="btn go" onClick={() => terminer(jour)}>Terminer le jour {cur}</button>}
      </div></div>
    </>
  );
}
