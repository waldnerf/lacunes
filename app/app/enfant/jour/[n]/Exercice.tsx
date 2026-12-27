"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Avancement from "../../Avancement";
import Revoir from "./Revoir";

const TEMPS: Record<string, string> = { present: "présent", imparfait: "imparfait", futur: "futur simple", conditionnel: "conditionnel", passe_compose: "passé composé", futur_proche: "futur proche", imperatif: "impératif" };

function Enonce({ t }: { t: string }) {
  const parts = t.replace(/\{\}/g, "___").split(/(\*\*[^*]+\*\*|___)/g);
  return <>{parts.map((p, i) => p === "___" ? <span key={i} className="trou" aria-label="mot à écrire" /> : p.startsWith("**") ? <mark key={i}>{p.slice(2, -2)}</mark> : <span key={i}>{p}</span>)}</>;
}

// bouton à deux touches : la première demande confirmation
function Rembobiner({ texte, onOk }: { texte: string; onOk: () => void }) {
  const [sur, setSur] = useState(false);
  return <button className={"btn " + (sur ? "go" : "ghost")} onClick={() => { if (!sur) return setSur(true); setSur(false); onOk(); }} onBlur={() => setSur(false)}>{sur ? "Effacer les réponses ?" : texte}</button>;
}

// Écrans (un exercice = un écran) d'une activité
function etapes(b: any) {
  const base = { partie: b.num, titre: b.titre, consigne: b.consigne };
  if (b.mode === "ecoute") return [{ ...base, kind: "ecoute", resume: b.resume, nb: b.nb }];
  if (b.mode === "dictee") return [{ ...base, kind: "dictee", n: 1, total: 1, nbPhrases: b.nbPhrases }];
  if (b.mode === "mots") return [{ ...base, kind: "dictee", mots: true, n: 1, total: 1, nbPhrases: b.nbMots }];

  if (b.mode === "phrases") return b.phrases.map((p: any, i: number) => ({ ...base, kind: "phrase", n: i + 1, total: b.phrases.length, consigneItem: p.consigne, enonce: p.enonce }));
  if (b.mode === "tab6") return b.lignes.map((l: any, i: number) => ({ ...base, kind: "tab6", n: i + 1, total: b.lignes.length, ...l }));
  if (b.mode === "tab") return b.lignes.map((l: any, i: number) => ({ ...base, kind: "tab", n: i + 1, total: b.lignes.length, ...l }));
  return b.lignes.map((l: any, i: number) => ({ ...base, kind: b.mode, n: i + 1, total: b.lignes.length, ...l }));
}

export default function Exercice({ v, par, corr = {}, parent = false, mots = [] }: { v: any; par: Record<string, number>; corr?: Record<string, { corrige: boolean; erreurs: number; n: number }>; parent?: boolean; mots?: string[] }) {
  const r = useRouter();
  const [prog, setProg] = useState<Record<string, number>>(par);
  const [actif, setActif] = useState<string | null>(null); // activité ouverte (null = liste)
  const [i, setI] = useState(0);
  const [occ, setOcc] = useState(false);
  const [rien, setRien] = useState(false);              // « Tout corriger » sans activité terminée
  const [fini, setFini] = useState(false);              // écran de fin d'activité (proposition de correction)
  const [phr, setPhr] = useState<string[] | null>(null); // phrases de la dictée audio
  const [vocal, setVocal] = useState<"ok" | "non" | null>(null);

  const totalDe = (b: any) => etapes(b).length;
  // numérotation continue des exercices sur la journée
  const avant = (id: string) => v.blocs.slice(0, v.blocs.findIndex((b: any) => b.id === id)).reduce((a: number, b: any) => a + totalDe(b), 0);
  const E = actif ? etapes(v.blocs.find((b: any) => b.id === actif)).map((e: any, k: number) => ({ ...e, no: avant(actif) + k + 1 })) : [];
  const complet = (b: any) => (prog[b.id] ?? 0) >= totalDe(b);
  const tout = v.blocs.every(complet);
  const suivante = v.blocs.find((b: any) => !complet(b));

  useEffect(() => { window.scrollTo({ top: 0 }); }, [i, actif]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (!actif) return; if (e.key === "ArrowRight") setI(x => Math.min(x + 1, E.length - 1)); if (e.key === "ArrowLeft") setI(x => Math.max(x - 1, 0)); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  function enregistrer(bloc: string, fait: number) {
    setProg(p => ({ ...p, [bloc]: Math.max(p[bloc] ?? 0, fait) }));
    fetch("/api/enfant/progres", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jour: v.jour, bloc, fait }) });
  }
  function ouvrir(b: any) { const t = totalDe(b); setI(complet(b) ? 0 : Math.min(prog[b.id] ?? 0, t - 1)); setActif(b.id); }
  function suivant() { enregistrer(actif!, i + 1); setI(i + 1); }
  function finirActivite() { setOcc(true); enregistrer(actif!, E.length); setTimeout(() => { setOcc(false); setFini(true); }, 150); }
  function quitterFin(prochain?: any) { setFini(false); setActif(null); r.refresh(); if (prochain) setTimeout(() => ouvrir(prochain), 0); }

  // parent : remet à zéro une activité ou tout le jour (avancement et correction)
  async function rembobiner(bloc?: string) {
    const rep = await fetch("/api/parent/reset", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jour: v.jour, bloc }) });
    if (!rep.ok) return;
    setProg(p => (bloc ? { ...p, [bloc]: 0 } : {})); setI(0); if (!bloc) setActif(null); r.refresh();
  }
  // « Continuer » après une correction : ouvre directement l’activité demandée (?a=…)
  useEffect(() => {
    const b = v.blocs.find((x: any) => x.id === new URLSearchParams(window.location.search).get("a"));
    if (b) { ouvrir(b); window.history.replaceState(null, "", window.location.pathname); }
  }, []);

  // Dictée audio : récupère les phrases à l'ouverture, lit avec la voix française du navigateur
  const bloc = actif ? v.blocs.find((b: any) => b.id === actif) : null;
  useEffect(() => {
    setPhr(null); setVocal(null);
    if (bloc?.mode !== "dictee" && bloc?.mode !== "mots") return;
    fetch(`/api/enfant/dictee?jour=${v.jour}&bloc=${bloc.id}`).then(x => x.json()).then(d => setPhr(d.phrases ?? d.mots ?? null)).catch(() => setPhr(null));
    setVocal(typeof window !== "undefined" && "speechSynthesis" in window ? "ok" : "non");
  }, [actif]);
  function lire(texte: string, avecPonctuation: boolean, lent = false) {
    if (!("speechSynthesis" in window)) { setVocal("non"); return; }
    const t = avecPonctuation ? texte.replace(/,/g, ", virgule,").replace(/\./g, ", point.").replace(/\?/g, ", point d’interrogation.").replace(/!/g, ", point d’exclamation.") : texte;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.lang = "fr-FR"; u.rate = lent ? 0.55 : 0.85;
    const voix = window.speechSynthesis.getVoices().find(x => x.lang.toLowerCase().startsWith("fr"));
    if (voix) u.voice = voix; else if (window.speechSynthesis.getVoices().length > 0) setVocal("non");
    window.speechSynthesis.speak(u);
  }

  /* ---------- LISTE DES ACTIVITÉS DU JOUR ---------- */
  if (!actif) {
    const faitTot = v.blocs.reduce((x: number, b: any) => x + Math.min(prog[b.id] ?? 0, totalDe(b)), 0), totTot = v.blocs.reduce((x: number, b: any) => x + totalDe(b), 0);
    const estCorrige = (b: any) => complet(b) && !!corr[b.id]?.corrige;
    const corrigeTout = v.blocs.every(estCorrige);
    const justes = v.blocs.reduce((x: number, b: any) => x + (corr[b.id]?.n ?? 0) - (corr[b.id]?.erreurs ?? 0), 0), sur = v.blocs.reduce((x: number, b: any) => x + (corr[b.id]?.n ?? 0), 0);
    const aCorriger = v.blocs.find((b: any) => (parent || complet(b)) && !corr[b.id]?.corrige) ?? v.blocs.find((b: any) => corr[b.id]?.corrige);
    return (
      <div className="lecture">
        <header className="bandeau"><div className="wrap large">
          <div className="top">
            <button className="nav" onClick={() => r.push("/enfant")} aria-label="Retour à mes jours">‹</button>
            <h1>Jour {v.jour}<small>{v.titreJour}</small></h1>
            
          </div>
        </div></header>
        <main className="wrap large jour-page">
          <aside className="objectif">
            <small>Objectif de la journée</small>
            <p>{v.objectif}</p>
            <Avancement fait={corrigeTout ? justes : faitTot} total={corrigeTout ? sur : totTot} corrige={corrigeTout} />
            <p className="cnt">{corrigeTout ? `✓ Corrigé : ${justes} justes sur ${sur}` : `${faitTot} / ${totTot} exercices · ${v.blocs.length} activités`}</p>
            {tout ? <button className="btn ghost" onClick={() => r.push("/enfant")}>Retour à mes jours</button>
              : <button className="btn go" onClick={() => suivante && ouvrir(suivante)}>{Object.values(prog).some(x => x > 0) ? "Continuer" : "Tout enchaîner"}</button>}
            {aCorriger ? <a className={"btn lien " + (tout && !corrigeTout ? "go" : "ghost")} href={`/enfant/jour/${v.jour}/corriger/${aCorriger.id}`}>{corrigeTout ? "Voir les corrections" : "Tout corriger"}</a>
              : <button className="btn ghost" onClick={() => setRien(true)}>Tout corriger</button>}
            {rien && !aCorriger && <p className="cnt" role="status">Termine d’abord une activité.</p>}
            {parent && faitTot > 0 && <Rembobiner texte="Recommencer la journée" onOk={() => rembobiner()} />}
          </aside>
          <section>
          <h2 className="titre-act">Les activités</h2>
          <div className="acts">
            {v.blocs.map((b: any) => {
              const t = totalDe(b), f = Math.min(prog[b.id] ?? 0, t), fini = f >= t;
              const c = corr[b.id], corrige = fini && !!c?.corrige;
              return (
                <button key={b.id} className={"act" + (fini ? " ok" : "") + (b === suivante ? " next" : "")} onClick={() => ouvrir(b)}>
                  <i>{b.num}</i>
                  <span className="act-t"><b>{b.titre}</b><span>{corrige ? `${c.n - c.erreurs} / ${c.n} justes` : `${f} / ${t} faits`} · n° {avant(b.id) + 1}{t > 1 ? ` à ${avant(b.id) + t}` : ""}</span><Avancement fait={corrige ? c.n - c.erreurs : f} total={corrige ? c.n : t} corrige={corrige} /></span>
                </button>
              );
            })}
          </div>
          {tout && <Revoir mots={mots} />}
          {tout && v.blocs.some((b: any) => !corr[b.id]?.corrige) && <p className="revoir-note">Corrige toutes les activités pour voir tous tes mots.</p>}
          </section>
        </main>
      </div>
    );
  }

  /* ---------- FIN D'ACTIVITÉ : proposer la correction ---------- */
  if (fini) {
    const prochaine = v.blocs.find((b: any) => b.id !== actif && !complet(b));
    return (
      <div className="lecture">
        <main className="wrap">
          <div className="top"><button className="nav" onClick={() => quitterFin()} aria-label="Retour aux activités">‹</button><h1>Bravo !<small>{bloc?.titre} terminé</small></h1></div>
          <div className="carte"><p className="phrase">Tu peux corriger ta feuille maintenant.</p></div>
          <div className="deux-btn">
            <a className="btn go" href={`/enfant/jour/${v.jour}/corriger/${actif}`}>Corriger ma feuille maintenant</a>
            <button className="btn ghost" onClick={() => quitterFin(prochaine)}>Continuer sans corriger</button>
          </div>
        </main>
      </div>
    );
  }

  /* ---------- UNE ACTIVITÉ, UN EXERCICE PAR ÉCRAN ---------- */
  const s = E[i], dernier = i === E.length - 1;
  return (
    <div className="lecture">
      <header className="bandeau"><div className="wrap large">
        <div className="top">
          <button className="nav" onClick={() => setActif(null)} aria-label="Retour aux activités">‹</button>
          <div className="suivi-ex"><b>Jour {v.jour}</b><span>{i + 1} / {E.length}</span></div>
          
        </div>
        <div className="prog"><span style={{ width: `${(100 * (i + 1)) / E.length}%` }} /></div>
      </div></header>
      <main className="wrap large lecture-ex">
        <div className="ex-grille">
        <div className="ex-corps">
        <div className="partie"><b>{s.partie}</b>{s.titre}</div>
        <p className={"consigne" + (i === 0 ? " grand" : "")}>{s.consigne}</p>

        {s.kind === "dictee" && <p className="no-dictee">n° {s.no}</p>}
        {s.kind === "dictee" && s.mots && <div className="carte dictee mots-g">
          <p className="aide3">Écoute chaque mot, puis écris-le sur ta feuille, bien numéroté. Tu peux le réécouter autant de fois que tu veux.</p>
          {vocal === "non" ? <p className="aide3">Pas de voix sur cet appareil : demande à un adulte de lire.</p> : Array.from({ length: s.nbPhrases }, (_, k) => <div key={k} className="dic-ligne"><span><b>Mot {k + 1}</b></span>
            <div><button className="btn go" disabled={!phr} onClick={() => phr && lire(phr[k], false)}>Écouter</button><button className="btn ghost" disabled={!phr} onClick={() => phr && lire(phr[k], false, true)}>Plus lentement</button></div></div>)}</div>}
        {s.kind === "dictee" && !s.mots && <div className="carte dictee">
          <p className="aide3">Écoute chaque phrase, puis écris-la sur ta feuille. Tu peux réécouter autant de fois que tu veux.</p>
          {vocal === "non" ? <p className="aide3">Pas de voix sur cet appareil : demande à un adulte de lire.</p> : <>
            <div className="dic-ligne tout"><span><b>Le texte en entier</b><small>Écoute d’abord, sans écrire. À la fin, réécoute-le pour te relire.</small></span>
              <div><button className="btn go" disabled={!phr} onClick={() => phr && lire(phr.join(" "), false)}>Écouter</button><button className="btn ghost" disabled={!phr} onClick={() => phr && lire(phr.join(" "), false, true)}>Plus lentement</button></div></div>
            {Array.from({ length: s.nbPhrases }, (_, k) => <div key={k} className="dic-ligne"><span><b>Phrase {k + 1}</b></span>
              <div><button className="btn go" disabled={!phr} onClick={() => phr && lire(phr[k], true)}>Écouter</button><button className="btn ghost" disabled={!phr} onClick={() => phr && lire(phr[k], true, true)}>Plus lentement</button></div></div>)}
          </>}</div>}
        {s.kind === "ecoute" && <div className="carte"><p className="phrase">{s.resume}</p>{s.nb && <div className="boxes">{Array.from({ length: s.nb }, (_, k) => <span key={k}>{k + 1}</span>)}</div>}</div>}
        {s.kind === "phrase" && <div className="carte"><span className="num">{s.no}</span><p className="phrase"><i className="cs">{s.consigneItem}</i><br />{s.enonce}</p></div>}
        {s.kind === "tab" && <div className="carte"><span className="num">{s.no}</span><div className="tab-t"><b>{s.verbe}</b><span className="etiq">{TEMPS[s.temps]}</span></div><div className="tab6 un"><div className="tl"><span>{s.personne}</span><i className="trou" /></div></div></div>}
        {s.kind === "tab6" && <div className="carte"><span className="num">{s.no}</span><div className="tab-t"><b>{s.verbe}</b><span className="etiq">{TEMPS[s.temps]}</span></div>
          <div className="tab6">{s.personnes.map((p: string, k: number) => <div key={k} className="tl"><span>{p}</span><i className="trou" /></div>)}</div></div>}
        {s.kind === "trou" && <div className="carte"><span className="num">{s.no}</span><p className="phrase"><Enonce t={s.enonce} /></p></div>}
        {s.kind === "texte" && <div className="carte"><span className="num">{s.no}</span><p className="phrase"><Enonce t={s.enonce} /></p></div>}
        {s.kind === "qcm" && <div className="carte"><span className="num">{s.no}</span><p className="phrase"><Enonce t={s.enonce} /></p>
          <div className="choix-qcm">{s.options.map((o: string, k: number) => <div key={k}><b>{"abcdefgh"[k]}</b><span>{o}</span></div>)}</div></div>}
        </div>
        <aside className="ex-nav" aria-label="Navigation de l’exercice">
          {dernier ? <button className="btn go" disabled={occ} onClick={finirActivite}>Terminer l’activité</button>
            : <button className="btn go" onClick={suivant}>Suivant</button>}
          <button className="btn ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Précédent</button>
          {parent && (prog[actif!] ?? 0) > 0 && <Rembobiner texte="Recommencer l’activité" onOk={() => rembobiner(actif!)} />}
        </aside>
        </div>
      </main>
    </div>
  );
}
