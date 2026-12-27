import ResourceList from "@/components/ResourceList";

export const metadata = { title: "Resources | AngryMaleVet Mission Control" };

export default function ResourcesPage() {
  return (
    <div className="stack">
      <section className="card accent-card">
        <p className="eyebrow">Resources</p>
        <h2>Primary sources and tools for independent reporting</h2>
        <p className="meta small">Every link goes to the original agency or publisher and opens in a new tab.</p>
      </section>
      <ResourceList />
    </div>
  );
}
