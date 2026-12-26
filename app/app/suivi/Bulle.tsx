"use client";
import { useEffect, useState } from "react";

// Bulle au survol (souris) ou au toucher (tablette) pour tout élément qui porte data-tip.
export default function Bulle() {
  const [b, setB] = useState<{ t: string; x: number; y: number } | null>(null);
  useEffect(() => {
    const voir = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.("[data-tip]");
      if (!el) return setB(null);
      setB({ t: el.getAttribute("data-tip")!, x: Math.min(Math.max(e.clientX, 130), window.innerWidth - 130), y: e.clientY });
    };
    const cacher = () => setB(null);
    document.addEventListener("pointermove", voir);
    document.addEventListener("pointerdown", voir);
    window.addEventListener("scroll", cacher, true);
    return () => { document.removeEventListener("pointermove", voir); document.removeEventListener("pointerdown", voir); window.removeEventListener("scroll", cacher, true); };
  }, []);
  return b ? <div className="bulle" role="tooltip" style={{ left: b.x, top: b.y }}>{b.t}</div> : null;
}
