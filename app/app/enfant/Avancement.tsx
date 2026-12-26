// Avant correction : noir = fait, blanc = à faire. Après correction (coche) : noir = juste, blanc = faux.
export default function Avancement({ fait, total, corrige = false }: { fait: number; total: number; corrige?: boolean }) {
  return (
    <span className="av" role="img" aria-label={`${fait} ${corrige ? "justes" : "faits"} sur ${total}`}>
      <span style={{ width: `${total ? (100 * fait) / total : 0}%` }} />
    </span>
  );
}
