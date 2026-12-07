"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { codeValide, jeton } from "@/lib/auth";

export async function connexion(fd: FormData) {
  const suite = String(fd.get("suite") ?? "");
  const dest = /^\d{1,2}:[\w-]{1,12}$/.test(suite) ? "/parent?corriger=" + suite : "/parent";
  if (!codeValide(String(fd.get("code") ?? ""))) redirect(dest + (dest.includes("?") ? "&" : "?") + "erreur=1");
  (await cookies()).set("lc", jeton(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 90, path: "/" });
  redirect(dest);
}
export async function deconnexion() { (await cookies()).delete("lc"); redirect("/parent"); }
