"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { codeValide, jeton } from "@/lib/auth";

export async function connexion(fd: FormData) {
  if (!codeValide(String(fd.get("code") ?? ""))) redirect("/parent?erreur=1");
  (await cookies()).set("lc", jeton(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 90, path: "/" });
  redirect("/parent");
}
export async function deconnexion() { (await cookies()).delete("lc"); redirect("/parent"); }
