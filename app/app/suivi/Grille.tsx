"use client";
import Link from "next/link";
import { useState } from "react";
import { Case } from "./Visuels";
import Barre from "./Barre";
import type { Etat } from "@/lib/tableau";

export type Cellule = { p: number; etat: Etat; ok: number; n: number; competences: { nom: string; faux: number; n: number }[]; rates: string[]; aussi: string[]; lien: string };
export type Ligne = { nom: string; cellules: (Cellule | null)[] };

// sujets × semaines ; toucher une case ouvre son détail
export default function Grille({ titre, semaines, lignes }: { titre: string; semaines: { id: string; nom: string; titre: string }[]; lignes: Ligne[] }) {
  const [sel, setSel] = useState<[number, number] | null>(null);
  const c = sel ? lignes[sel[0]].cellules[sel[1]] : null;
  return (
    <section className="pan">
      <h2>{titre}</h2>
      <div className="defile">
        <table className="tb-sem carre">
          <thead><tr><th>Semaine</th>{semaines.map(s => <th key={s.id} scope="col"><Link href={`/suivi/semaine/${s.id}`} data-tip={s.titre} aria-label={s.titre}>{s.nom}</Link></th>)}</tr></thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={l.nom}>
                <th scope="row">{l.nom}</th>
                {l.cellules.map((x, k) => (
                  <td key={semaines[k].id}>
                    {x ? <button type="button" aria-pressed={sel?.[0] === i && sel[1] === k} onClick={() => setSel(sel?.[0] === i && sel[1] === k ? null : [i, k])}><Case etat={x.etat} p={x.p} n={x.n} nom={`${l.nom}, ${semaines[k].nom}`} /></button>
                      : <span className="case vide" aria-label={`${l.nom}, ${semaines[k].nom} : pas encore vu`} role="img" />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sel && c && (
        <div className="detail-case" aria-live="polite">
          <h3>{lignes[sel[0]].nom} · {semaines[sel[1]].titre} · {c.p} %</h3>
          {c.competences.map(f => <Barre key={f.nom} nom={f.nom} p={Math.round((100 * f.faux) / f.n)} val={`${Math.round((100 * f.faux) / f.n)} %`} sous={`${f.faux} faux sur ${f.n}`} />)}
          <p>{c.rates.length ? <>À revoir : <span className="mots">{c.rates.map(m => <b key={m}>{m}</b>)}</span></> : "Aucune erreur."}</p>
          {c.aussi.length > 0 && <p>Autres mots faux : <span className="mots">{c.aussi.map(m => <b key={m}>{m}</b>)}</span></p>}
          <p><Link href={c.lien}>Voir la semaine jour par jour ›</Link></p>
        </div>
      )}
    </section>
  );
}
