import IranBoard from "@/components/IranBoard";

export const metadata = { title: "Military | AngryMaleVet Mission Control" };

export default function MilitaryPage() {
  return (
    <div className="stack">
      <section className="card">
        <p className="eyebrow">Military</p>
        <h2>Situation cards are on the way</h2>
        <p className="meta">
          This page will hold U.S. conflicts, international conflicts, intelligence community, veterans and benefits, and
          policy, each with archive and revive, notes, and trend charts. Until then, the current U.S./Iran board is shown below.
        </p>
      </section>
      <IranBoard />
    </div>
  );
}
