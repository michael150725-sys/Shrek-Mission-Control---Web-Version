import ImportOldNotes from "@/components/military/ImportOldNotes";
import SituationsBoard from "@/components/military/SituationsBoard";
import TopicFeeds from "@/components/military/TopicFeeds";

export const metadata = { title: "Military | AngryMaleVet Mission Control" };

export default function MilitaryPage() {
  return (
    <div className="stack">
      <ImportOldNotes />
      <SituationsBoard />
      <TopicFeeds />
    </div>
  );
}
