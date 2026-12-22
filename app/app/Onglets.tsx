import Link from "next/link";

// Onglets de navigation de l'enfant : toujours visibles sous le titre
export default function Onglets({ actif }: { actif: "exercices" | "progres" }) {
  return (
    <nav className="onglets-nav" aria-label="Sections">
      <Link href="/enfant" className={actif === "exercices" ? "on" : ""} aria-current={actif === "exercices" ? "page" : undefined}>Mes exercices</Link>
      <Link href="/suivi" className={actif === "progres" ? "on" : ""} aria-current={actif === "progres" ? "page" : undefined}>Mes progrès</Link>
    </nav>
  );
}
