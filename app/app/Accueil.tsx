import Link from "next/link";
export default function Accueil() {
  return (
    <Link className="nav" href="/" aria-label="Accueil" title="Accueil">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v10h13V10" /></svg>
    </Link>
  );
}
