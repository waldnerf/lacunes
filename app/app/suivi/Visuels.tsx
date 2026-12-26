import { NOMS_ETAT, court } from "@/lib/format";
import type { Etat, Point } from "@/lib/tableau";

// teinte continue : blanc à 100 %, noir à 40 % et moins
const teinte = (p: number) => { const a = Math.min(1, (100 - p) / 60); return { background: `rgba(0,0,0,${a.toFixed(2)})`, color: a > 0.52 ? "#fff" : "#000" }; };
export function Case({ etat, p, n, nom }: { etat: Etat; p: number | null; n: number; nom: string }) {
  const t = p === null ? NOMS_ETAT.vide : `${p} % sur ${n}${etat === "peu" ? ", peu de réponses" : ""}`;
  return <span className={`case ${p === null ? "vide" : etat === "peu" ? "peu" : ""}`} style={p === null ? undefined : teinte(p)} aria-label={`${nom}, ${t}`} data-tip={`${nom} : ${t}`} role="img">{p === null ? "" : p + " %"}</span>;
}
export function Legende() {
  return (
    <p className="cle">
      <span>Réussite<i className="degrade" />40 % et moins → 100 %</span>
      <span><i className="case vide" />Pas encore vu</span>
    </p>
  );
}
// série temporelle : un point par jour travaillé
export function Courbe({ points, nom, mini = false, large = 620, haut = 150 }: { points: (Point | null)[]; nom: string; mini?: boolean; large?: number; haut?: number }) {
  const w = mini ? 140 : large, h = mini ? 30 : haut, G = mini ? 4 : 30, D = mini ? 4 : 40, H = mini ? 4 : 18, B = mini ? 4 : 20;
  const x = (i: number) => (points.length < 2 ? (G + w - D) / 2 : G + (i * (w - G - D)) / (points.length - 1));
  const y = (p: number) => H + ((100 - p) * (h - H - B)) / 100;
  const pts = points.flatMap((pt, i) => (pt ? [{ ...pt, X: x(i), Y: y(pt.p) }] : []));
  const dernier = pts[pts.length - 1];
  const chaque = Math.max(1, Math.ceil(points.length / 7));
  return (
    <svg className="courbe" viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w }} role="img" aria-label={`${nom} : ${pts.map(p => `${court(p.date)} ${p.p} %`).join(", ") || "aucune donnée"}`}>
      {!mini && [0, 50, 100].map(g => <g key={g}><line x1={G} x2={w - D} y1={y(g)} y2={y(g)} className="grille" /><text x={G - 5} y={y(g) + 4} textAnchor="end">{g}</text></g>)}
      <polyline points={pts.map(p => `${p.X},${p.Y}`).join(" ")} />
      {pts.map(p => <g key={p.date} data-tip={`${court(p.date)} : ${p.p} % de réussite, ${p.n} réponses`}><circle cx={p.X} cy={p.Y} r={mini ? 2.5 : 4} />{!mini && <circle cx={p.X} cy={p.Y} r={16} className="zone" />}</g>)}
      {!mini && dernier && <text x={dernier.X + 8} y={dernier.Y + 4} className="val">{dernier.p} %</text>}
    </svg>
  );
}
