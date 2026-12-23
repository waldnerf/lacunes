"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Barre de navigation du site : toujours visible en haut
const LIENS = [
  { href: "/enfant", nom: "Mes exercices", test: (p: string) => p.startsWith("/enfant") },
  { href: "/suivi", nom: "Mes progrès", test: (p: string) => p.startsWith("/suivi") },
  { href: "/parent", nom: "Parent", test: (p: string) => p.startsWith("/parent") },
];

// Écran toujours allumé (Screen Wake Lock) : actif par défaut, mémorisé sur l'appareil
function Veille() {
  const [on, setOn] = useState(true);
  const [ok, setOk] = useState(false);
  const lock = useRef<any>(null);

  useEffect(() => { setOn(localStorage.getItem("faucon:veille") !== "off"); setOk("wakeLock" in navigator); }, []);

  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let mort = false;
    const prendre = async () => { try { lock.current = await (navigator as any).wakeLock.request("screen"); } catch { /* refus : batterie faible, onglet masqué */ } };
    const revenir = () => { if (document.visibilityState === "visible" && !mort) prendre(); };
    prendre();
    document.addEventListener("visibilitychange", revenir);
    return () => { mort = true; document.removeEventListener("visibilitychange", revenir); lock.current?.release?.().catch(() => {}); lock.current = null; };
  }, [on]);

  if (!ok) return null;
  const bascule = () => { const n = !on; setOn(n); localStorage.setItem("faucon:veille", n ? "on" : "off"); };
  const t = on ? "Écran toujours allumé : oui (toucher pour laisser la veille)" : "Écran toujours allumé : non (toucher pour garder l’écran allumé)";
  return (
    <button type="button" className={"icone" + (on ? " on" : "")} onClick={bascule} aria-pressed={on} aria-label={t} title={t}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 18V6" /><path d="M3 14h18v4" /><path d="M21 18v-4a3 3 0 0 0-3-3h-7v3" /><circle cx="7" cy="11" r="1.6" />
        {on && <path d="M4 3l16 18" />}
      </svg>
    </button>
  );
}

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
        <Veille />
      </nav>
    </header>
  );
}
