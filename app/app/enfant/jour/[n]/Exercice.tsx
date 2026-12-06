"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const TEMPS: Record<string, string> = { present: "présent", imparfait: "imparfait", futur: "futur simple", conditionnel: "conditionnel", passe_compose: "passé composé", futur_proche: "futur proche", imperatif: "impératif" };

function Enonce({ t }: { t: string }) {
  const parts = t.replace(/\{\}/g, "___").split(/(\*\*[^*]+\*\*|___)/g);
  return <>{parts.map((p, i) => p === "___" ? <span key={i} className="trou" aria-label="mot à écrire" /> : p.startsWith("**") ? <mark key={i}>{p.slice(2, -2)}</mark> : <span key={i}>{p}</span>)}</>;
}

// Une étape = un écran = une phrase
function etapes(blocs: any[]) {
  const out: any[] = [];
  blocs.forEach((b: any) => {
    const base = { partie: b.num, titre: b.titre, consigne: b.consigne };
    if (b.mode === "ecoute") out.push({ ...base, kind: "ecoute", resume: b.resume, nb: b.nb });
    else if (b.mode === "phrases") b.phrases.forEach((p: any, i: number) => out.push({ ...base, kind: "phrase", n: i + 1, total: b.phrases.length, consigneItem: p.consigne, enonce: p.enonce }));
    else if (b.mode === "tab") b.lignes.forEach((l: any, i: number) => out.push({ ...base, kind: "tab", n: i + 1, total: b.lignes.length, ...l }));
    else b.lignes.forEach((l: any, i: number) => out.push({ ...base, kind: b.mode, n: i + 1, total: b.lignes.length, ...l }));
  });
  return out;
}

export default function Exercice({ v, fait, start }: { v: any; fait: boolean; start: number }) {
  const E = etapes(v.blocs);
  const r = useRouter();
  const [i, setI] = useState(start);
  const [occ, setOcc] = useState(false);
  const s = E[i];
  const dePartie = E.filter(x => x.partie === s.partie);
  const rang = dePartie.indexOf(s) + 1; // position dans l'activité en cours
  const dernier = i === E.length - 1, nouvellePartie = i === 0 || E[i - 1].partie !== s.partie;

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") setI(x => Math.min(x + 1, E.length - 1)); if (e.key === "ArrowLeft") setI(x => Math.max(x - 1, 0)); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [E.length]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [i]);

  function suivant() {
    setI(i + 1);
    if (!fait) fetch("/api/enfant/progres", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jour: v.jour, fait: i + 1 }) });
  }
  async function fin() {
    setOcc(true);
    if (!fait) await fetch("/api/enfant/fini", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jour: v.jour }) });
    r.push("/enfant"); r.refresh();
  }

  return (
    <div className="lecture">
      <main className="wrap">
        <div className="top">
          <button className="nav" onClick={() => r.push("/enfant")} aria-label="Retour à mes jours">‹</button>
          <div className="suivi-ex"><b>Jour {v.jour}</b><span>{rang} / {dePartie.length}</span></div>
        </div>
        <div className="prog"><span style={{ width: `${(100 * rang) / dePartie.length}%` }} /></div>

        <div className="partie"><b>{s.partie}</b>{s.titre}</div>
        <p className={"consigne" + (nouvellePartie ? " grand" : "")}>{s.consigne}</p>

        {s.kind === "ecoute" && <div className="carte"><p className="phrase">{s.resume}</p>{s.nb && <div className="boxes">{Array.from({ length: s.nb }, (_, k) => <span key={k}>{k + 1}</span>)}</div>}</div>}
        {s.kind === "phrase" && <div className="carte"><span className="num">{s.n}</span><p className="phrase"><i className="cs">{s.consigneItem}</i><br />{s.enonce}</p></div>}
        {s.kind === "tab" && <div className="carte"><span className="num">{s.n}</span><p className="phrase verbe"><b>{s.verbe}</b></p><p className="temps"><span>{TEMPS[s.temps]}</span></p><p className="phrase">{s.personne} <span className="trou" /></p></div>}
        {s.kind === "trou" && <div className="carte"><span className="num">{s.n}</span><p className="phrase"><Enonce t={s.enonce} /></p>{s.aide && <p className="aide2">{s.aide}</p>}</div>}
        {s.kind === "texte" && <div className="carte"><span className="num">{s.n}</span><p className="phrase"><Enonce t={s.enonce} /></p></div>}
        {s.kind === "qcm" && <div className="carte"><span className="num">{s.n}</span><p className="phrase"><Enonce t={s.enonce} /></p>
          <div className="choix-qcm">{s.options.map((o: string, k: number) => <div key={k}><b>{"abcdefgh"[k]}</b><span>{o}</span></div>)}</div></div>}
      </main>
      <div className="barre"><div className="wrap bar2">
        <button className="btn ghost petit" disabled={i === 0} onClick={() => setI(i - 1)}>Précédent</button>
        {dernier ? <button className="btn go" disabled={occ} onClick={fin}>{fait ? "Retour" : "J’ai fini"}</button>
          : <button className="btn go" onClick={suivant}>Suivant</button>}
      </div></div>
    </div>
  );
}
