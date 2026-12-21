import Link from "next/link";
// Logo faucon en haut à droite : ramène à l'accueil
export default function Accueil() {
  return (
    <Link className="marque" href="/" aria-label="Accueil" title="Accueil">
      <img src="/oiseaux/faucon.png" alt="" />
    </Link>
  );
}
