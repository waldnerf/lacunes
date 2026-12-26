import Barre from "./Barre";
import { erreurs, fautes, libelleCompetences } from "@/lib/semaines";
import { GROUPES, notees } from "@/lib/tableau";
import type { Mesure } from "@/lib/mesures";

// Cadre fixe : les mêmes lignes, dans le même ordre, quelle que soit la semaine.
const DICTEES = [["PHONO", "Dictée de mots"], ["P-DICT", "Dictée de phrases"]];
const estDictee = (m: Mesure) => DICTEES.some(([t]) => t === m.type);

function Ligne({ nom, m, href, note }: { nom: string; m: Mesure[]; href?: string; note?: string }) {
  const x = notees(m);
  if (!x.length) return <Barre nom={nom} href={href} p={0} val="–" />;
  const enDictee = x.filter(v => !v.juste && estDictee(v)).length;
  const faux = x.filter(v => !v.juste).length;
  return <Barre nom={nom} href={href} p={erreurs(x)} val={`${erreurs(x)} %`} sous={note ?? (faux ? `${faux} faux sur ${x.length}${enDictee ? `, dont ${enDictee} en dictée` : ""} · ${fautes(x).slice(0, 3).join(", ")}` : undefined)} />;
}

export function CadreSujets({ lignes }: { lignes: { id: string; groupe: string; nom: string; m: Mesure[] }[] }) {
  return (
    <div className="cadre">
      {GROUPES.map(g => (
        <div key={g}><h3>{g}</h3>{lignes.filter(l => l.groupe === g).map(l => <Ligne key={l.id} nom={l.nom} m={l.m} href={`/suivi/notion/${l.id}`} />)}</div>
      ))}
    </div>
  );
}

const DOMAINES = [["V-", "Conjugaison"], ["G-", "Accords"], ["H-", "Homophones"], ["L-", "Orthographe"]];
export function CadreCompetences({ mesures }: { mesures: Mesure[] }) {
  const libelle = libelleCompetences(), noms = Object.entries(libelle);
  // la dictée est une compétence : chaque mot raté renvoie aussi à la règle qu’il teste
  const teste = (x: Mesure[]) => [...new Set(notees(x).filter(v => !v.juste).map(v => libelle[v.competence] ?? v.competence))];
  return (
    <div className="cadre">
      <div><h3>Dictée</h3>{DICTEES.map(([t, nom]) => { const x = mesures.filter(m => m.type === t), r = teste(x); return <Ligne key={t} nom={nom} m={x} note={r.length ? `à revoir : ${r.join(" · ")}` : undefined} />; })}</div>
      {DOMAINES.map(([prefixe, g]) => (
        <div key={g}><h3>{g}</h3>{noms.filter(([c]) => c.startsWith(prefixe)).map(([c, nom]) => <Ligne key={c} nom={nom} m={mesures.filter(m => m.competence === c)} />)}</div>
      ))}
    </div>
  );
}
