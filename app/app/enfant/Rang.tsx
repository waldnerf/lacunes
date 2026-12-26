import { RANGS, rang, quinzaine } from "@/lib/rangs";

const court = (t: number) => new Intl.DateTimeFormat("fr-BE", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(t));

// l'oiseau = le score de la quinzaine : progrès (exercices corrigés) → réussite → rang
export default async function Rang({ compact = false }: { compact?: boolean }) {
  const q = await quinzaine();
  const { i, actuel, suivant } = rang(q.p);
  if (compact) return (
    <div className="tb-oiseau">
      <img src={`/oiseaux/${actuel.id}.png`} alt="" />
      <div><b>{actuel.nom}</b>
        <span>{q.p === null ? "nouvelle quinzaine" : `${q.p} % · ${q.ok} justes sur ${q.n}`}{suivant ? ` · ${suivant.nom} à ${suivant.seuil} %` : ""}</span>
        <span>remise à zéro dans {q.reste} jour{q.reste > 1 ? "s" : ""}</span></div>
    </div>
  );
  return (
    <section className="rang">
      <div className="rang-t">
        <span><small>Ton oiseau</small><b>{actuel.nom}</b></span>
        <p>{suivant ? <>Prochain : <strong>{suivant.nom}</strong> à {suivant.seuil} %</> : "Tu as atteint le plus haut rang !"}</p>
      </div>
      <p className="rang-q">
        <span>{q.p === null ? "Nouvelle quinzaine : à toi de jouer" : <><strong>{q.p} %</strong> de réussite · {q.ok} justes sur {q.n}</>}</span>
        <span>{court(q.debut)} – {court(q.fin - 86400000)} · <strong>remise à zéro dans {q.reste} jour{q.reste > 1 ? "s" : ""}</strong></span>
      </p>
      <ol>
        {RANGS.map((r, k) => (
          <li key={r.id} className={k > i ? "a-venir" : k === i ? "cur" : "fait"}>
            <img src={`/oiseaux/${r.id}.png`} alt="" />
            <span>{r.nom}</span>
            <span className="seuil">{r.seuil ? `${r.seuil} %` : "départ"}</span>
          </li>
        ))}
      </ol>
      <div className="piste" aria-hidden="true">
        <span className="plein" style={{ width: `${(100 * i) / (RANGS.length - 1)}%` }} />
        {RANGS.map((r, k) => <i key={r.id} className={k <= i ? "on" : ""} style={{ left: `${(100 * k) / (RANGS.length - 1)}%` }} />)}
      </div>
    </section>
  );
}
