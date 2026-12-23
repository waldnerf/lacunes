import Veille from "./Veille";
export default function EnfantLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<Veille /></>;
}
