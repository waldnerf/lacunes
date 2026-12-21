import { RANGS, rang, reussites } from "@/lib/rangs";

export default async function Rang() {
  const points = await reussites();
  const { i, actuel, suivant } = rang(points);
  const part = suivant ? (points - actuel.seuil) / (suivant.seuil - actuel.seuil) : 1;
  return (
    <section className="rang">
      <img className="rang-moi" src={`/oiseaux/${actuel.id}.png`} alt="" />
      <div>
      <small>Ton oiseau</small>
      <b>{actuel.nom}</b>
      <div className="prog"><span style={{ width: `${100 * part}%` }} /></div>
      <p>{suivant ? `Encore ${suivant.seuil - points} bonnes réponses pour devenir ${suivant.nom}` : "Tu as atteint le plus haut rang !"}</p>
      </div>
      <ol>
        {RANGS.map((r, k) => (
          <li key={r.id} className={k > i ? "a-venir" : k === i ? "cur" : ""}>
            <img src={`/oiseaux/${r.id}.png`} alt="" />
            <span>{r.nom}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
