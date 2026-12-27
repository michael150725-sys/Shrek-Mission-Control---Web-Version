import SituationDetail from "@/components/military/SituationDetail";

export const metadata = { title: "Situation | AngryMaleVet Mission Control" };

export default async function SituationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SituationDetail id={id} />;
}
