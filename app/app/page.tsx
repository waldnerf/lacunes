import Link from "next/link";
import Accueil from "./Accueil";

export default function Page() {
  return (
    <main className="wrap accueil">
      <div className="top"><h1>Faucon</h1><Accueil /></div>
      <p className="sub">Qui es-tu ?</p>
      <Link className="choix" href="/enfant"><span>Enfant</span><small>Les exercices du jour</small></Link>
      <Link className="choix alt" href="/suivi"><span>Progrès</span><small>Tout ce qui a été fait</small></Link>
      <Link className="choix alt" href="/parent"><span>Parent</span><small>Corriger et suivre (code requis)</small></Link>
    </main>
  );
}
