import "./globals.css";
import Nav from "./Nav";
export const metadata = { title: "Faucon", robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><Nav />{children}</body></html>);
}
