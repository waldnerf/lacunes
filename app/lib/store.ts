import { promises as fs } from "fs";
import path from "path";

// Stockage clé/valeur : Postgres (Neon) si DATABASE_URL, sinon fichier local (dev) ou /tmp (Vercel sans base : volatil).
const url = process.env.DATABASE_URL;
const FILE = process.env.DATA_FILE || (process.env.VERCEL ? "/tmp/lacunes-db.json" : path.join(process.cwd(), ".data", "db.json"));
let sql: any = null;

async function pg() {
  if (!url) return null;
  if (!sql) {
    const { neon } = await import("@neondatabase/serverless");
    sql = neon(url);
    await sql`create table if not exists kv (k text primary key, v jsonb not null)`;
  }
  return sql;
}
async function lireFichier(): Promise<Record<string, any>> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch { return {}; }
}

export async function get<T = any>(k: string): Promise<T | null> {
  const s = await pg();
  if (s) { const r = await s`select v from kv where k = ${k}`; return r[0]?.v ?? null; }
  const d = await lireFichier();
  return d[k] ?? null;
}
export async function set(k: string, v: any): Promise<void> {
  const s = await pg();
  if (s) { await s`insert into kv (k, v) values (${k}, ${JSON.stringify(v)}::jsonb) on conflict (k) do update set v = excluded.v`; return; }
  const d = await lireFichier();
  d[k] = v;
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(d));
}
