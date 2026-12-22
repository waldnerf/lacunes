import Link from "next/link";
import type { Mesure } from "@/lib/mesures";

export type Ligne = { id: string; nom: string; niveau: number; href?: string; test: (m: Mesure) => boolean };
const jourDate = (m: { debut: string; jour: number }) => Date.parse(m.debut) + (m.jour - 1) * 86400000;
const court = (t: number) => new Intl.DateTimeFormat("fr-BE", { day: "numeric", month: "numeric", timeZone: "UTC" }).format(new Date(t));

// Carte de chaleur : lignes = notions, colonnes = jours (historique). Plus c'est foncé, plus la réussite est haute ; le chiffre est toujours écrit.
export default function Heatmap({ lignes, mesures, par = "jour" }: { lignes: Ligne[]; mesures: Mesure[]; par?: "jour" | "semaine" }) {
  const cle = (m: Mesure) => (par === "semaine" ? Date.parse(m.debut) : jourDate(m));
  const jours = [...new Set(mesures.map(cle))].sort((a, b) => a - b);
  const idSem = (t: number) => mesures.find(m => cle(m) === t)!.semaine;
  if (!jours.length) return <p className="sub">La carte apparaîtra dès que des exercices auront été corrigés.</p>;
  return (
    <div className="defile">
      <table className="chaleur">
        <thead><tr><th scope="col" />{jours.map(t => <th scope="col" key={t}>{par === "semaine" ? <Link href={`/suivi/semaine/${idSem(t)}`} title="Voir les jours de cette semaine">{court(t)} ›</Link> : court(t)}</th>)}</tr></thead>
        <tbody>
          {lignes.map(l => {
            const mm = mesures.filter(l.test);
            if (!mm.length) return null;
            return (
              <tr key={l.id} className={"n" + l.niveau}>
                <th scope="row">{l.href ? <Link href={l.href}>{l.nom}</Link> : l.nom}</th>
                {jours.map(t => {
                  const c = mm.filter(m => cle(m) === t);
                  if (!c.length) return <td key={t} className="vide" />;
                  const j = c.filter(m => m.juste).length, p = Math.round((100 * j) / c.length);
                  return <td key={t} title={`${l.nom} · ${par === "semaine" ? "semaine du " : ""}${court(t)} : ${j} sur ${c.length}`} style={{ background: `rgba(0,0,0,${(0.06 + 0.84 * (p / 100) ** 2).toFixed(2)})`, color: p >= 70 ? "#fff" : "#000" }}>{p}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="legende">Réussite en % par {par === "semaine" ? "semaine" : "jour"} : <i className="h1" /> faible <i className="h2" /> moyenne <i className="h3" /> forte · case vide = pas travaillé</p>
    </div>
  );
}
