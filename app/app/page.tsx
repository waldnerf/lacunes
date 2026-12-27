import Link from "next/link";

export default function Page() {
  return (
    <main className="wrap large accueil">
      <div className="top"><h1>Faucon</h1></div>
      <div className="trois">
        <Link className="choix" href="/enfant"><img src="/oiseaux/enfant.png" alt="" width={120} height={120} /><span>Enfant</span><small>Les exercices du jour</small></Link>
        <Link className="choix" href="/suivi"><img src="/oiseaux/progres.png" alt="" width={120} height={120} /><span>Progrès</span><small>Tout ce qui a été fait</small></Link>
        <Link className="choix" href="/parent"><img src="/oiseaux/parent.png" alt="" width={120} height={120} /><span>Parent</span><small>Corriger et suivre (code requis)</small></Link>
      </div>
    </main>
  );
}
