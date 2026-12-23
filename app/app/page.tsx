import Link from "next/link";

export default function Page() {
  return (
    <main className="wrap large accueil">
      <div className="top"><h1>Faucon</h1></div>
      <div className="trois">
        <Link className="choix" href="/enfant"><span>Enfant</span><small>Les exercices du jour</small></Link>
        <Link className="choix" href="/suivi"><span>Progrès</span><small>Tout ce qui a été fait</small></Link>
        <Link className="choix" href="/parent"><span>Parent</span><small>Corriger et suivre (code requis)</small></Link>
      </div>
    </main>
  );
}
