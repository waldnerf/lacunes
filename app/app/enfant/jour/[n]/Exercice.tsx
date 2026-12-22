"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Accueil from "@/app/Accueil";

const TEMPS: Record<string, string> = { present: "présent", imparfait: "imparfait", futur: "futur simple", conditionnel: "conditionnel", passe_compose: "passé composé", futur_proche: "futur proche", imperatif: "impératif" };

function Enonce({ t }: { t: string }) {
  const parts = t.replace(/\{\}/g, "___").split(/(\*\*[^*]+\*\*|___)/g);
  return <>{parts.map((p, i) => p === "___" ? <span key={i} className="trou" aria-label="mot à écrire" /> : p.startsWith("**") ? <mark key={i}>{p.slice(2, -2)}</mark> : <span key={i}>{p}</span>)}</>;
}

// Écrans (un exercice = un écran) d'une activité
function etapes(b: any) {
  const base = { partie: b.num, titre: b.titre, consigne: b.consigne };
  if (b.mode === "ecoute") return [{ ...base, kind: "ecoute", resume: b.resume, nb: b.nb }];
  if (b.mode === "dictee") return [
    { ...base, kind: "dictee", phase: "tout1", n: 1, total: b.nbPhrases + 2, titreEcran: "1. Écoute le texte en entier", aide: "Ne l’écris pas encore." },
    ...Array.from({ length: b.nbPhrases }, (_, k) => ({ ...base, kind: "dictee", phase: "phrase", k, n: k + 2, total: b.nbPhrases + 2, titreEcran: `Phrase ${k + 1} sur ${b.nbPhrases}`, aide: "Écoute, puis écris la phrase sur ta feuille." })),
    { ...base, kind: "dictee", phase: "tout2", n: b.nbPhrases + 2, total: b.nbPhrases + 2, titreEcran: "Relis-toi : écoute le texte en entier", aide: "Corrige ta feuille si besoin." },
  ];
  if (b.mode === "phrases") return b.phrases.map((p: any, i: number) => ({ ...base, kind: "phrase", n: i + 1, total: b.phrases.length, consigneItem: p.consigne, enonce: p.enonce }));
  if (b.mode === "tab6") return b.lignes.map((l: any, i: number) => ({ ...base, kind: "tab6", n: i + 1, total: b.lignes.length, ...l }));
  if (b.mode === "tab") return b.lignes.map((l: any, i: number) => ({ ...base, kind: "tab", n: i + 1, total: b.lignes.length, ...l }));
  return b.lignes.map((l: any, i: number) => ({ ...base, kind: b.mode, n: i + 1, total: b.lignes.length, ...l }));
}

export default function Exercice({ v, par, corr = {} }: { v: any; par: Record<string, number>; corr?: Record<string, { corrige: boolean; erreurs: number }> }) {
  const r = useRouter();
  const [prog, setProg] = useState<Record<string, number>>(par);
  const [actif, setActif] = useState<string | null>(null); // activité ouverte (null = liste)
  const [i, setI] = useState(0);
  const [occ, setOcc] = useState(false);
  const [fini, setFini] = useState(false);              // écran de fin d'activité (proposition de correction)
  const [phr, setPhr] = useState<string[] | null>(null); // phrases de la dictée audio
  const [vocal, setVocal] = useState<"ok" | "non" | null>(null);

  const E = actif ? etapes(v.blocs.find((b: any) => b.id === actif)) : [];
  const totalDe = (b: any) => etapes(b).length;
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

  // Dictée audio : récupère les phrases à l'ouverture, lit avec la voix française du navigateur
  const bloc = actif ? v.blocs.find((b: any) => b.id === actif) : null;
  useEffect(() => {
    setPhr(null); setVocal(null);
    if (bloc?.mode !== "dictee") return;
    fetch(`/api/enfant/dictee?jour=${v.jour}&bloc=${bloc.id}`).then(x => x.json()).then(d => setPhr(d.phrases ?? null)).catch(() => setPhr(null));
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
    return (
      <div className="lecture">
        <main className="wrap">
          <div className="top">
            <button className="nav" onClick={() => r.push("/enfant")} aria-label="Retour à mes jours">‹</button>
            <h1>Jour {v.jour}<small>{v.titreJour}</small></h1>
            <Accueil />
          </div>
          <p className="sub">Choisis une activité, ou enchaîne-les dans l’ordre.</p>
          <div className="acts">
            {v.blocs.map((b: any) => {
              const t = totalDe(b), f = Math.min(prog[b.id] ?? 0, t), fini = f >= t;
              const c = corr[b.id], corrige = fini && !!c?.corrige;
              return (
                <div key={b.id} className="act-w">
                  <button className={"act" + (fini ? " ok" : "") + (corrige ? " corr" : "") + (b === suivante ? " next" : "")} onClick={() => ouvrir(b)}>
                    <i>{corrige ? "✓✓" : fini ? "✓" : b.num}</i>
                    <span className="act-t"><b>{b.titre}</b><span>{corrige ? `Corrigé · ${c.erreurs} erreur${c.erreurs > 1 ? "s" : ""}` : `${f} / ${t} exercices`}</span><span className="mini"><span style={{ width: `${(100 * f) / t}%` }} /></span></span>
                    <span className="act-go">{fini ? "Revoir" : f > 0 ? "Continuer" : "Ouvrir"} →</span>
                  </button>
                  {fini && !corrige && <a className="corr-link" href={`/enfant/jour/${v.jour}/corriger/${b.id}`}>Corriger ma feuille →</a>}
                </div>
              );
            })}
          </div>
        </main>
        <div className="barre"><div className="wrap">
          {tout ? <button className="btn ghost" onClick={() => r.push("/enfant")}>Retour à mes jours</button>
            : <button className="btn go" onClick={() => suivante && ouvrir(suivante)}>{Object.values(prog).some(x => x > 0) ? "Continuer" : "Tout enchaîner"} : {suivante?.titre}</button>}
        </div></div>
      </div>
    );
  }

  /* ---------- FIN D'ACTIVITÉ : proposer la correction ---------- */
  if (fini) {
    const prochaine = v.blocs.find((b: any) => b.id !== actif && !complet(b));
    return (
      <div className="lecture">
        <main className="wrap">
          <div className="top"><button className="nav" onClick={() => quitterFin()} aria-label="Retour aux activités">‹</button><h1>Bravo !<small>{bloc?.titre} terminé</small></h1><Accueil /></div>
          <div className="carte"><p className="phrase">Tu peux corriger ta feuille maintenant.</p></div>
          <a className="btn go" style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: 16 }} href={`/enfant/jour/${v.jour}/corriger/${actif}`}>Corriger ma feuille maintenant</a>
          <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => quitterFin(prochaine)}>{prochaine ? "Plus tard : activité suivante" : "Plus tard : retour au jour"}</button>
        </main>
      </div>
    );
  }

  /* ---------- UNE ACTIVITÉ, UN EXERCICE PAR ÉCRAN ---------- */
  const s = E[i], dernier = i === E.length - 1;
  return (
    <div className="lecture">
      <main className="wrap">
        <div className="top">
          <button className="nav" onClick={() => setActif(null)} aria-label="Retour aux activités">‹</button>
          <div className="suivi-ex"><b>Jour {v.jour}</b><span>{i + 1} / {E.length}</span></div>
          <Accueil />
        </div>
        <div className="prog"><span style={{ width: `${(100 * (i + 1)) / E.length}%` }} /></div>

        <div className="partie"><b>{s.partie}</b>{s.titre}</div>
        <p className={"consigne" + (i === 0 ? " grand" : "")}>{s.consigne}</p>

        {s.kind === "dictee" && <div className="carte"><p className="phrase">{s.titreEcran}</p><p className="aide2">{s.aide}</p>
          {vocal === "non" ? <p className="aide2">Pas de voix sur cet appareil : demande à un adulte de lire.</p>
            : <button className="btn go" style={{ marginTop: 14 }} disabled={!phr} onClick={() => phr && lire(s.phase === "phrase" ? phr[s.k] : phr.join(" "), s.phase === "phrase")}>{phr ? "▶ Écouter" : "Chargement…"}</button>}
          {vocal !== "non" && phr && <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => lire(s.phase === "phrase" ? phr[s.k] : phr.join(" "), s.phase === "phrase", true)}>🐢 Écouter lentement</button>}
          {s.phase === "phrase" && vocal !== "non" && <p className="aide2">Tu peux réécouter autant de fois que tu veux.</p>}</div>}
        {s.kind === "ecoute" && <div className="carte"><p className="phrase">{s.resume}</p>{s.nb && <div className="boxes">{Array.from({ length: s.nb }, (_, k) => <span key={k}>{k + 1}</span>)}</div>}</div>}
        {s.kind === "phrase" && <div className="carte"><span className="num">{s.n}</span><p className="phrase"><i className="cs">{s.consigneItem}</i><br />{s.enonce}</p></div>}
        {s.kind === "tab" && <div className="carte"><span className="num">{s.n}</span><p className="phrase verbe"><b>{s.verbe}</b></p><p className="temps"><span>{TEMPS[s.temps]}</span></p><p className="phrase">{s.personne} <span className="trou" /></p></div>}
        {s.kind === "tab6" && <div className="carte"><span className="num">{s.n}</span><p className="phrase verbe"><b>{s.verbe}</b></p><p className="temps"><span>{TEMPS[s.temps]}</span></p>
          <div className="serie6">{s.personnes.map((p: string, k: number) => <p key={k} className="phrase">{p} <span className="trou" /></p>)}</div></div>}
        {s.kind === "trou" && <div className="carte"><span className="num">{s.n}</span><p className="phrase"><Enonce t={s.enonce} /></p>{s.aide && <p className="aide2">{s.aide}</p>}</div>}
        {s.kind === "texte" && <div className="carte"><span className="num">{s.n}</span><p className="phrase"><Enonce t={s.enonce} /></p></div>}
        {s.kind === "qcm" && <div className="carte"><span className="num">{s.n}</span><p className="phrase"><Enonce t={s.enonce} /></p>
          <div className="choix-qcm">{s.options.map((o: string, k: number) => <div key={k}><b>{"abcdefgh"[k]}</b><span>{o}</span></div>)}</div></div>}
      </main>
      <div className="barre"><div className="wrap bar2">
        <button className="btn ghost petit" disabled={i === 0} onClick={() => setI(i - 1)}>Précédent</button>
        {dernier ? <button className="btn go" disabled={occ} onClick={finirActivite}>Terminer l’activité</button>
          : <button className="btn go" onClick={suivant}>Suivant</button>}
      </div></div>
    </div>
  );
}
