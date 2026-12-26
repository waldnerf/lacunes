// Usage : node .claude/skills/prochains-jours/scores.mjs <resultats.json> <semaine.json> [semaine.noeuds.json]
import { readFileSync } from "fs";
const [resF, semF, noeudsF] = process.argv.slice(2);
if (!resF || !semF) { console.error("usage : scores.mjs resultats.json semaine.json [noeuds.json]"); process.exit(1); }
const lire = f => JSON.parse(readFileSync(f, "utf8"));
const res = lire(resF), sem = lire(semF), noeuds = noeudsF ? lire(noeudsF) : {};
const perimetre = lire("app/data/perimetre.json");
// mêmes lignes, mêmes rattachements et mêmes seuils que « Mes progrès »
const taxo = lire("app/data/taxonomie.json").noeuds, rangees = lire("app/data/rangees.json");
const pere = new Map(taxo.map(n => [n.id, n.parent]));
const parDefaut = Object.fromEntries(taxo.flatMap(n => (n.competences ?? []).map(c => [c, n.id])));
const rangee = noeud => { for (let k = noeud; k; k = pere.get(k)) { const r = rangees.find(x => x.noeuds.includes(k)); if (r) return r.nom; } return "hors tableau"; };
const etat = s => (s.n < 5 ? "pas assez vu" : s.pct >= 85 ? "acquis" : s.pct >= 60 ? "en cours" : "à travailler");
const index = new Map(sem.jours.flatMap(j => j.blocs.flatMap(b => b.items.map(it => [it.id, { j: j.jour, b, it }]))));
const all = [], inconnus = [];
for (const r of res.items) {
  const x = index.get(r.id);
  if (!x) { inconnus.push(r.id); continue; }
  if (r.etat === "juste" || r.etat === "faux") all.push({ ...x, ok: r.etat === "juste", ecrit: r.ecrit, noeud: noeuds[r.id] ?? x.it.noeud ?? parDefaut[x.it.competence] ?? null });
}
const score = a => ({ ok: a.filter(x => x.ok).length, n: a.length, pct: a.length ? Math.round((100 * a.filter(x => x.ok).length) / a.length) : null });
const par = f => Object.fromEntries(Object.entries(Object.groupBy(all, f)).map(([k, v]) => [k, score(v)]).sort((a, b) => a[1].pct - b[1].pct));
const attendu = x => x.it.reponses?.[0] ?? x.it.cible ?? "";
const fautes = all.filter(x => !x.ok);
console.log(JSON.stringify({
  semaine: res.quinzaine,
  total: score(all),
  par_jour: par(x => "J" + x.j),
  par_ligne_mes_progres: Object.fromEntries(Object.entries(par(x => rangee(x.noeud))).map(([k, v]) => [k, { ...v, etat: etat(v) }])),
  par_noeud: par(x => x.noeud),
  par_competence_R_C_P: par(x => x.it.format),
  par_type_exercice: par(x => x.b.type),
  noeud_x_type: par(x => x.noeud + " / " + x.b.type),
  rates: fautes.map(x => ({ jour: x.j, type: x.b.type, noeud: x.noeud, attendu: attendu(x), ...(x.ecrit ? { ecrit: x.ecrit } : {}) })),
  mots_libres: res.mots_libres ?? [],
  part_des_erreurs_avec_ecrit: fautes.length ? Math.round((100 * fautes.filter(x => x.ecrit).length) / fautes.length) : null,
  exercices_par_jour: Math.round(all.length / new Set(all.map(x => x.j)).size),
  ids_inconnus: inconnus,
  perimetre,
}, null, 1));
