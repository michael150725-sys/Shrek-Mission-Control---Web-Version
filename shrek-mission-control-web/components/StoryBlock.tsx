"use client";

import type { Story } from "@/lib/cluster";
import Cite from "./Cite";
import PinButton from "./PinButton";

function ago(value?: string) {
  if (!value) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (Number.isNaN(mins)) return "";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  return hrs < 24 ? `${hrs} hr ago` : `${Math.round(hrs / 24)} d ago`;
}

export default function StoryBlock({
  story,
  size,
  actions,
  situationId,
}: {
  story: Story;
  size: "top" | "mid" | "small";
  actions?: React.ReactNode;
  situationId?: string;
}) {
  const lead = story.outlets[0];
  const Heading = size === "top" ? "h3" : "h4";
  return (
    <div className={`story story-${size}`}>
      <div className="story-main">
        <Heading className="story-title">
          {story.headline}
          {story.outlets.map((o, i) => (
            <Cite key={o.sourceId} n={i + 1} outlet={o} />
          ))}
        </Heading>
        {size !== "small" && story.summary ? <p className="story-summary">{story.summary}</p> : null}
        <p className="small story-meta">
          {story.outletCount > 1
            ? `Covered by ${story.outletCount} outlets: ${story.outlets.map((o) => o.sourceName).join(", ")}`
            : `${lead.sourceName} only`}
          {story.latest ? ` · ${ago(story.latest)}` : ""}
        </p>
      </div>
      <div className="story-actions">
        {actions}
        <PinButton
        item={{
          situationId,
          link: lead.link,
          title: lead.title,
          sourceId: lead.sourceId,
          sourceName: lead.sourceName,
          summary: lead.summary,
          publishedAt: lead.publishedAt,
        }}
        />
      </div>
    </div>
  );
}
