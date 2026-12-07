import { estParent } from "@/lib/auth";
import { connexion } from "./actions";
import Encodage from "./Encodage";

export const dynamic = "force-dynamic";
export default async function Parent({ searchParams }: { searchParams: Promise<{ erreur?: string; corriger?: string }> }) {
  const sp = await searchParams;
  const m = /^(\d{1,2}):([\w-]{1,12})$/.exec(sp.corriger ?? "");
  const init = m ? { jour: Number(m[1]), bloc: m[2] } : null;
  if (!(await estParent())) {
    const e = sp.erreur;
    return (
      <main className="login">
        <h1 style={{ font: "400 2.4rem/1 var(--serif)", margin: 0 }}>Espace parent</h1>
        <form action={connexion}>
          {init && <input type="hidden" name="suite" value={`${init.jour}:${init.bloc}`} />}
          <input name="code" type="password" placeholder="Code d’accès" autoFocus autoComplete="current-password" />
          {e && <div className="msg ko">Code incorrect.</div>}
          <button className="btn" type="submit">Entrer</button>
        </form>
      </main>
    );
  }
  return <Encodage init={init} />;
}
