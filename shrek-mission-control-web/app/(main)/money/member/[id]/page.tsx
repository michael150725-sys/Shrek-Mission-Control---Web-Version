import { notFound } from "next/navigation";
import MemberProfile from "@/components/money/MemberProfile";
import { BIOGUIDE_RE } from "@/lib/fm/member";

export const metadata = { title: "Member profile | AngryMaleVet Mission Control" };

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!BIOGUIDE_RE.test(id)) notFound();
  return <MemberProfile id={id} />;
}
