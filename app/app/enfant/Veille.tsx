"use client";
import { useEffect, useRef, useState } from "react";

// Garde l'écran allumé (Screen Wake Lock). Actif par défaut, mémorisé sur la tablette.
export default function Veille() {
  const [on, setOn] = useState(true);
  const [ok, setOk] = useState(true);
  const lock = useRef<any>(null);

  useEffect(() => { setOn(localStorage.getItem("faucon:veille") !== "off"); setOk("wakeLock" in navigator); }, []);

  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let mort = false;
    const prendre = async () => {
      try { lock.current = await (navigator as any).wakeLock.request("screen"); } catch { /* refus : batterie faible, onglet masqué */ }
    };
    const revenir = () => { if (document.visibilityState === "visible" && !mort) prendre(); };
    prendre();
    document.addEventListener("visibilitychange", revenir);
    return () => { mort = true; document.removeEventListener("visibilitychange", revenir); lock.current?.release?.().catch(() => {}); lock.current = null; };
  }, [on]);

  const bascule = () => { const n = !on; setOn(n); localStorage.setItem("faucon:veille", n ? "on" : "off"); };
  if (!ok) return null;
  return (
    <div className="veille">
      <button type="button" className="btn ghost" onClick={bascule} aria-pressed={on}>
        Écran toujours allumé : {on ? "oui" : "non"}
      </button>
    </div>
  );
}
