"use client";

import { useCallback, useEffect, useState } from "react";
import type { Story } from "@/lib/cluster";
import { TOPICS, type TopicId } from "@/lib/topics";
import StoryBlock from "../StoryBlock";

type Payload = { stories: Story[]; basedOnCount: number; generatedAt: string };

export default function TopicFeeds() {
  const [topic, setTopic] = useState<TopicId>("us-conflicts");
  const [data, setData] = useState<Partial<Record<TopicId, Payload>>>({});
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (id: TopicId) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/topics/${id}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const json = (await res.json()) as Payload;
      setData((d) => ({ ...d, [id]: json }));
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!data[topic]) void load(topic);
  }, [topic, data, load]);

  const current = data[topic];
  return (
    <section className="card accent-card accent-green">
      <div className="toolbar">
        <div>
          <h2>Topic feeds</h2>
          <p className="meta">Stories from the last 48 hours, pulled from the news outlets and the military and veterans feeds.</p>
        </div>
      </div>
      <div className="subtabs" role="tablist" aria-label="Topic">
        {TOPICS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={topic === t.id}
            className={topic === t.id ? "subtab active" : "subtab"}
            onClick={() => setTopic(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {failed && !current ? (
        <p className="form-error" role="alert">
          Couldn&apos;t load this topic right now.
        </p>
      ) : null}
      {loading && !current ? <p className="meta">Loading...</p> : null}
      {current && !current.stories.length ? <p className="meta">Nothing matched this topic in the last 48 hours.</p> : null}
      <div className="story-list">
        {current?.stories.map((s, i) => (
          <StoryBlock key={s.id} story={s} size={i < 3 ? "mid" : "small"} />
        ))}
      </div>
    </section>
  );
}
