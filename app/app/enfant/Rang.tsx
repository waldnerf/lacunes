import { RANGS, rang, reussites } from "@/lib/rangs";

export default async function Rang() {
  const points = await reussites();
  const { i, actuel, suivant } = rang(points);
  const part = suivant ? (points - actuel.seuil) / (suivant.seuil - actuel.seuil) : 1;
  const pas = Math.floor(10 * part); // des petits pas plutôt qu’un grand compte à rebours
  const elan = pas < 1 ? "Envole-toi !" : pas < 5 ? "C’est parti !" : pas < 8 ? "Tu montes bien !" : "Tu y es presque !";
  return (
    <section className="rang">
      <img className="rang-moi" src={`/oiseaux/${actuel.id}.png`} alt="" />
      <div>
      <small>Ton oiseau</small>
      <b>{actuel.nom}</b>
      <div className="pas" aria-hidden="true">{Array.from({ length: 10 }, (_, k) => <i key={k} className={k < pas ? "on" : ""} />)}</div>
      <p>{suivant ? <>{elan} Prochain oiseau : <strong>{suivant.nom}</strong></> : "Tu as atteint le plus haut rang !"}</p>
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
