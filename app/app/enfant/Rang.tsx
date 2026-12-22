import { RANGS, rang, reussites } from "@/lib/rangs";

export default async function Rang() {
  const points = await reussites();
  const { i, actuel, suivant } = rang(points);
  const part = suivant ? (points - actuel.seuil) / (suivant.seuil - actuel.seuil) : 1;
  const n = RANGS.length - 1;
  const plein = Math.min(100, (100 * (suivant ? i + part : n)) / n); // la piste va du centre du 1er rapace au centre du dernier
  const elan = part < 0.1 ? "Envole-toi !" : part < 0.5 ? "C’est parti !" : part < 0.8 ? "Tu montes bien !" : "Tu y es presque !";
  return (
    <section className="rang">
      <div className="rang-t">
        <span><small>Ton oiseau</small><b>{actuel.nom}</b></span>
        <p>{suivant ? <>{elan} Prochain oiseau : <strong>{suivant.nom}</strong></> : "Tu as atteint le plus haut rang !"}</p>
      </div>
      <ol>
        {RANGS.map((r, k) => (
          <li key={r.id} className={k > i ? "a-venir" : k === i ? "cur" : "fait"}>
            <img src={`/oiseaux/${r.id}.png`} alt="" />
            <span>{r.nom}</span>
          </li>
        ))}
      </ol>
      <div className="piste" aria-hidden="true">
        <span className="plein" style={{ width: `${plein}%` }} />
        {RANGS.map((r, k) => <i key={r.id} className={k <= i ? "on" : ""} style={{ left: `${(100 * k) / n}%` }} />)}
      </div>
    </section>
  );
}
