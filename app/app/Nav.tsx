"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Barre de navigation du site : toujours visible en haut
const LIENS = [
  { href: "/enfant", nom: "Mes exercices", test: (p: string) => p.startsWith("/enfant") },
  { href: "/suivi", nom: "Mes progrès", test: (p: string) => p.startsWith("/suivi") },
  { href: "/parent", nom: "Parent", test: (p: string) => p.startsWith("/parent") },
];

export default function Nav() {
  const p = usePathname() ?? "/";
  return (
    <header className="site-nav">
      <nav aria-label="Navigation">
        <Link href="/" className="marque-nav" aria-label="Accueil Faucon" aria-current={p === "/" ? "page" : undefined}>
          <img src="/oiseaux/faucon.png" alt="" /><b>Faucon</b>
        </Link>
        <ul>
          {LIENS.map(l => (
            <li key={l.href}><Link href={l.href} className={l.test(p) ? "on" : ""} aria-current={l.test(p) ? "page" : undefined}>{l.nom}</Link></li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
