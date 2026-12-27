import ComingSoon from "@/components/ComingSoon";

export const metadata = { title: "Resources | AngryMaleVet Mission Control" };

export default function ResourcesPage() {
  return (
    <ComingSoon
      title="Resources"
      blurb="Primary sources and tools for independent reporting."
      items={[
        "Founding documents: Constitution, Declaration, Bill of Rights, Federalist Papers",
        "Primary sources: Congress.gov, Federal Register, Supreme Court, CRS, GAO, CBO, FOIA",
        "Military and veterans: VA, DoD, DD214 requests, DVIDS footage",
        "Verification, fact-checking, and journalism ethics and legal help",
      ]}
    />
  );
}
