import Encodage from "@/app/parent/Encodage";

export const dynamic = "force-dynamic";
export default async function Corriger({ params }: { params: Promise<{ n: string; bloc: string }> }) {
  const { n, bloc } = await params;
  return <Encodage init={{ jour: Number(n), bloc }} enfant />;
}
