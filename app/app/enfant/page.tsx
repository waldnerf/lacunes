import Link from "next/link";
import { getSemaine, jourDuJour } from "@/lib/content";
import { vueEnfant } from "@/lib/enfant";

export const dynamic = "force-dynamic";
const TEMPS: Record<string, string> = { present: "présent", imparfait: "imparfait", futur: "futur simple", conditionnel: "conditionnel", passe_compose: "passé composé", futur_proche: "futur proche", imperatif: "impératif" };

function Enonce({ t }: { t: string }) {
  const parts = t.replace(/\{\}/g, "___").split(/(\*\*[^*]+\*\*|___)/g);
  return <>{parts.map((p, i) => p === "___" ? <span key={i} className="trou" /> : p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>)}</>;
}

export default async function Enfant({ searchParams }: { searchParams: Promise<{ j?: string }> }) {
  const sem = await getSemaine();
  const q = Number((await searchParams).j);
  const v = vueEnfant(sem, q >= 1 && q <= sem.jours.length ? q : jourDuJour(sem));
  return (
    <main className="wrap">
      <div className="top">
        <Link className={"nav" + (v.jour <= 1 ? " off" : "")} href={`/enfant?j=${v.jour - 1}`} aria-label="Jour précédent">‹</Link>
        <h1>Jour {v.jour}<small>sur {v.nbJours}</small></h1>
        <Link className={"nav" + (v.jour >= v.nbJours ? " off" : "")} href={`/enfant?j=${v.jour + 1}`} aria-label="Jour suivant">›</Link>
      </div>
      <p className="sub">{v.titreJour}. Écris tes réponses sur ta feuille, en numérotant.</p>
      {v.blocs.map((b: any) => (
        <section key={b.id}>
          <div className="bt"><b>{b.num}</b>{b.titre}</div>
          <div className="cons">{b.consigne}</div>
          {b.mode === "ecoute" && <div className="ecoute">{b.resume}{b.nb && <div className="boxes">{Array.from({ length: b.nb }, (_, i) => <span key={i}>{i + 1}</span>)}</div>}</div>}
          {b.mode === "phrases" && b.phrases.map((p: any, i: number) => <div className="ln" key={p.id}><span className="n">{i + 1}</span><span><i>{p.consigne}</i> {p.enonce}</span></div>)}
          {b.mode === "tab" && <table className="tab"><tbody>{b.lignes.map((l: any, i: number) => <tr key={l.id}><td className="n">{i + 1}</td><td>{l.verbe}</td><td>{TEMPS[l.temps]}</td><td className="pers">{l.personne} …</td></tr>)}</tbody></table>}
          {b.mode === "trou" && b.lignes.map((l: any, i: number) => <div className="ln" key={l.id}><span className="n">{i + 1}</span><span><Enonce t={l.enonce} />{l.aide && <span className="aide">({l.aide})</span>}</span></div>)}
          {b.mode === "texte" && b.lignes.map((l: any, i: number) => <div className="ln" key={l.id}><span className="n">{i + 1}</span><span><Enonce t={l.enonce} /></span></div>)}
          {b.mode === "qcm" && b.lignes.map((l: any, i: number) => (
            <div className="ln" key={l.id} style={{ display: "block" }}>
              <span className="n" style={{ marginRight: 12 }}>{i + 1}</span><Enonce t={l.enonce} />
              <div className="opts">{l.options.map((o: string, k: number) => <span className="opt" key={k}><i>{"abcdefgh"[k]}</i>{o}</span>)}</div>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
