import { cookies } from "next/headers";
import { createHash } from "crypto";

const code = () => process.env.ACCESS_CODE || (process.env.NODE_ENV === "production" ? "" : "dev");
export const jeton = () => createHash("sha256").update("lacunes|" + code()).digest("hex");
export const codeValide = (c: string) => !!code() && c === code();
export async function estParent(): Promise<boolean> {
  if (!code()) return false;
  return (await cookies()).get("lc")?.value === jeton();
}
