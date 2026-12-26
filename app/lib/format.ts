// utilisable côté navigateur (aucun accès aux fichiers)
import type { Etat } from "./tableau";
export const NOMS_ETAT: Record<Etat, string> = { bon: "acquis", moyen: "en cours", faible: "à travailler", peu: "pas assez vu", vide: "non évalué" };
export const court = (d: string) => new Intl.DateTimeFormat("fr-BE", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(d));
