// Phrase complète avec la bonne réponse en évidence
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function gras(t: string, k: string) {
  return t.split(/(\*\*[^*]+\*\*)/g).map((x, i) => x.startsWith("**") ? <b key={k + i}>{x.slice(2, -2)}</b> : <span key={k + i}>{x}</span>);
}
export function Phrase({ it }: { it: any }) {
  const rep: string = it.type === "PHONO" ? it.cible : it.reponses?.[0] ?? it.cible ?? "";
  if (it.type === "PHONO" || !it.enonce && it.type !== "C-TAB") return <mark>{rep}</mark>;
  if (it.type === "C-TAB") return <><span>{it.personne === "je" && /^[aeéèêiouh]/i.test(rep) ? "j’" : it.personne} </span><mark>{rep}</mark> {it.verbe ? <small>{it.verbe}, {({ present: "présent", imparfait: "imparfait", passe_compose: "passé composé", futur_proche: "futur proche" } as any)[it.temps] ?? it.temps}</small> : null}</>;
  const t: string = it.enonce ?? "";
  const m = /\{\}|___/.exec(t);
  if (m) return <>{gras(t.slice(0, m.index), "a")}<mark>{rep}</mark>{gras(t.slice(m.index + m[0].length), "b")}</>;
  const c = t.replace(/\*\*/g, "");
  const w = new RegExp("(?<![\\p{L}])" + esc(rep) + "(?![\\p{L}])", "u").exec(c);
  if (w) return <>{c.slice(0, w.index)}<mark>{rep}</mark>{c.slice(w.index + rep.length)}</>;
  return <>{gras(t, "c")} <span className="fl">→</span> <mark>{rep}</mark></>;
}

