import Link from "next/link";

export default function Accueil() {
  return (
    <main className="wrap accueil">
      <h1>Français</h1>
      <p className="sub">Qui es-tu ?</p>
      <Link className="choix" href="/enfant"><span>Enfant</span><small>Les exercices du jour</small></Link>
      <Link className="choix alt" href="/parent"><span>Parent</span><small>Corriger et suivre (code requis)</small></Link>
    </main>
  );
}
