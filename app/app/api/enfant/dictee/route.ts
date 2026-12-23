import { NextResponse } from "next/server";
import { getSemaine } from "@/lib/content";
import { phrasesDictee } from "@/lib/enfant";

export const dynamic = "force-dynamic";
// Dictée AUDIO (activée par audio:true dans le contenu) : renvoie les phrases à faire lire par la voix du navigateur.
// Le texte n'est jamais dans le HTML de la page : il n'est demandé qu'à l'ouverture de l'activité.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const jour = Number(u.searchParams.get("jour")), bloc = u.searchParams.get("bloc");
  const sem = await getSemaine();
  const b = sem.jours.find((j: any) => j.jour === jour)?.blocs.find((x: any) => x.id === bloc);
  if (b?.type === "PHONO" && b.audio === true) return NextResponse.json({ mots: b.items.map((it: any) => String(it.cible)) }, { headers: { "cache-control": "no-store" } }); // dictée de mots
  if (!b || b.type !== "P-DICT" || b.audio !== true) return NextResponse.json({ erreur: "introuvable" }, { status: 404 });
  return NextResponse.json({ phrases: phrasesDictee(b.texte) }, { headers: { "cache-control": "no-store" } });
}
