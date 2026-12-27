import ComingSoon from "@/components/ComingSoon";

export const metadata = { title: "Studio | AngryMaleVet Mission Control" };

export default function StudioPage() {
  return (
    <ComingSoon
      title="Studio"
      blurb="Your creator workspace."
      items={[
        "Story board: pinned articles that stay until you unpin them",
        "Brief builder: pick pins and copy a clean fact block with sources",
        "Ideas and content calendar",
        "Corrections log",
      ]}
    />
  );
}
