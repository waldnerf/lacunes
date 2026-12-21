import Link from "next/link";

export default function Accueil() {
  return (
    <main className="wrap accueil">
      <img className="logo" src="/oiseaux/faucon.png" alt="" />
      <h1>Faucon</h1>
      <p className="sub">Qui es-tu ?</p>
      <Link className="choix" href="/enfant"><span>Enfant</span><small>Les exercices du jour</small></Link>
      <Link className="choix alt" href="/parent"><span>Parent</span><small>Corriger et suivre (code requis)</small></Link>
    </main>
  );
}
