import type { Mesure } from "./mesures";
import { TYPES, court, dateDe, etat, notees, pct, type Rangee } from "./tableau";

// Analyse écrite, produite par des règles fixes à partir des corrections de la semaine (aucune IA).
type Ligne = Rangee & { m: Mesure[] };
const uniques = (m: Mesure[], max: number) => [...m.filter(x => !x.juste).reduce((a, x) => a.set(x.attendu, (a.get(x.attendu) ?? 0) + 1), new Map<string, number>())]
  .sort((a, b) => b[1] - a[1]).slice(0, max).map(x => x[0]).filter(Boolean);

export function analyser(tout: Mesure[], lignes: Ligne[]) {
  const debut = tout.map(m => m.debut).sort().pop();
  const sem = tout.filter(m => m.debut === debut), n = notees(sem);
  if (!n.length) return null;

  // contenu : seulement les notions avec au moins 5 réponses
  const notions = lignes.map(l => { const m = l.m.filter(x => x.debut === debut); return { ...l, m, e: etat(m) }; }).filter(l => l.e.n >= 5);
  const faibles = notions.filter(l => l.e.p! < 85).sort((a, b) => a.e.p! - b.e.p!).slice(0, 3);
  const acquis = notions.filter(l => l.e.p! >= 85);
  const contenu = faibles.map(l => ({ id: l.id, nom: l.nom, p: l.e.p!, rates: uniques(l.m, 6), retenir: l.retenir }));

  // forme : type d'exercice et volume
  const types = [...new Set(n.map(m => m.type))].map(t => { const x = n.filter(m => m.type === t); return { nom: TYPES[t] ?? t, type: t, p: pct(x)!, n: x.length }; })
    .filter(t => t.n >= 5).sort((a, b) => a.p - b.p);
  const forme: string[] = [];
  if (types.length > 1) forme.push(`Le plus difficile : ${types[0].nom} (${types[0].p} %). Le plus facile : ${types[types.length - 1].nom} (${types[types.length - 1].p} %).`);
  const qcm = types.find(t => t.type === "R-QCM");
  if (qcm && qcm.p >= 95) forme.push("Les QCM sont presque toujours réussis : ils apprennent peu. Mieux vaut écrire la réponse.");
  const series = types.find(t => t.type === "C-TAB");
  if (series && series.p >= 85 && series.n / n.length >= 0.25) forme.push(`Les séries prennent ${Math.round((100 * series.n) / n.length)} % du travail et sont réussies à ${series.p} % : les raccourcir pour les verbes acquis.`);
  const jours = [...new Set(n.map(dateDe))].sort().map(d => { const x = n.filter(m => dateDe(m) === d); return { d, p: pct(x)!, n: x.length }; });
  const moyenne = Math.round(n.length / jours.length);
  if (moyenne > 55) forme.push(`Environ ${moyenne} exercices par jour : c’est beaucoup, viser 45.`);
  const fautes = sem.filter(m => !m.juste);
  if (fautes.length >= 5 && fautes.filter(m => m.ecrit).length / fautes.length < 0.3) forme.push("Ce que l’enfant a écrit est rarement noté : remplir « il a écrit » permet de voir si c’est la règle, l’accord ou le son.");

  // plan : une priorité par jour, puis un mélange de tout ce qui a été raté
  const plan = contenu.map((c, i) => ({ jour: `Jour ${i + 1}`, quoi: c.nom, mots: c.rates.slice(0, 4) }));
  if (contenu.length) plan.push({ jour: `Jour ${contenu.length + 1}`, quoi: "Mélange de tout ce qui a été raté", mots: uniques(sem, 8) });

  const tri = [...jours].sort((a, b) => a.p - b.p);
  const resume = `${n.filter(m => m.juste).length} réussites sur ${n.length} (${pct(n)} %).` + (jours.length > 1 ? ` Meilleur jour : ${court(tri[tri.length - 1].d)} (${tri[tri.length - 1].p} %), plus difficile : ${court(tri[0].d)} (${tri[0].p} %).` : "");
  return { resume, contenu, acquis: acquis.map(a => a.nom), forme, plan };
}
