// barre à trois teintes : blanc = à faire, gris = fait, noir = corrigé
export default function Avancement({ fait, corrige, total }: { fait: number; corrige: number; total: number }) {
  const pc = (n: number) => `${total ? (100 * n) / total : 0}%`;
  return (
    <span className="av" role="img" aria-label={`${fait} faits et ${corrige} corrigés sur ${total}`}>
      <span className="av-c" style={{ width: pc(corrige) }} /><span className="av-f" style={{ width: pc(Math.max(0, fait - corrige)) }} />
    </span>
  );
}
export const Cle = () => <p className="av-cle"><span><i />à faire</span><span><i className="av-f" />fait</span><span><i className="av-c" />corrigé</span></p>;
