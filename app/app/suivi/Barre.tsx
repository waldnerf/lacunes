import Link from "next/link";

// barre horizontale : libellé, proportion, valeur
export default function Barre({ nom, p, val, href, sous }: { nom: string; p: number; val: string; href?: string; sous?: string }) {
  return (
    <div className="hbar" data-tip={val === "–" ? `${nom} : pas encore vu` : `${nom} : ${val}${sous ? " · " + sous : ""}`}>
      <span>{href ? <Link href={href}>{nom}</Link> : nom}</span>
      <i aria-hidden="true"><b style={{ width: `${p}%` }} /></i>
      <em>{val}</em>
      {sous && <small>{sous}</small>}
    </div>
  );
}
