// Variété des mots d'une semaine à l'autre : node mots.mjs <semaine.json> [semaines précédentes…]
// Pour chaque jour : mots pleins différents, part de mots nouveaux (jamais vus les jours ni semaines d'avant).
import fs from "node:fs";
const OUTILS = new Set("le la les un une des du de d l au aux à a et ou en dans sur sous chez avec pour par ne pas je j tu il elle nous vous ils elles on mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ce cet cette ces qui que est sont es êtes sommes suis ai as avez avons ont très tôt toi".split(" "));
const mots = t => (String(t ?? "").toLowerCase().match(/[a-zàâçéèêëîïôöûùüœ]+/g) ?? []).filter(m => m.length > 1 && !OUTILS.has(m));
const lire = f => JSON.parse(fs.readFileSync(f, "utf8"));
const duJour = j => new Set(j.blocs.flatMap(b => [
  ...(b.items ?? []).flatMap(i => [...mots(String(i.enonce ?? "").replace(/___|\{\}/g, " ")), ...(i.reponses ?? []).flatMap(mots)]),
  ...(b.phrases ?? []).flatMap(p => [...mots(p.enonce), ...mots(p.reponse)]), ...mots(b.texte)]));
const [cible, ...avant] = process.argv.slice(2);
const vus = new Set(avant.flatMap(f => lire(f).jours.flatMap(j => [...duJour(j)])));
let faible = false;
for (const j of lire(cible).jours) {
  const m = [...duJour(j)], neufs = m.filter(x => !vus.has(x)), part = Math.round((100 * neufs.length) / m.length);
  console.log(`jour ${j.jour} : ${m.length} mots différents, ${neufs.length} nouveaux (${part} %)`);
  if (part < 60) faible = true;
  m.forEach(x => vus.add(x));
}
if (faible) { console.log("Variété insuffisante : viser au moins 60 % de mots nouveaux chaque jour."); process.exitCode = 1; }
