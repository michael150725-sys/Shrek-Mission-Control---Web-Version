import Studio from "@/components/studio/Studio";

export const metadata = { title: "Studio | AngryMaleVet Mission Control" };

export default function StudioPage() {
  return (
    <div className="stack">
      <section className="card accent-card">
        <p className="eyebrow">Studio</p>
        <h2>Your creator workspace</h2>
        <p className="meta small">Pinned stories, briefs with sources, content ideas, and a corrections log. Saved for everyone who signs in.</p>
      </section>
      <Studio />
    </div>
  );
}
