"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCcw } from "lucide-react";
import type { Story } from "@/lib/cluster";
import StoryBlock from "./StoryBlock";

type Payload = { generatedAt: string; sourcesOk: number; sourcesTotal: number; stories: Story[] };

const REFRESH_MS = 3 * 60 * 1000;
const WINDOWS = [
  { hours: 1, label: "Last hour" },
  { hours: 6, label: "Last 6 hours" },
] as const;

function minutesOld(value?: string) {
  if (!value) return Infinity;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? Infinity : Math.max(0, Math.round((Date.now() - t) / 60000));
}

// Newest first, so a breaking-news reader sees what just landed at the top. One request covers
// both windows: the 6 hour list is filtered down to the last hour in the browser.
export default function Breaking() {
  const [data, setData] = useState<Payload | null>(null);
  const [hours, setHours] = useState<1 | 6>(1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rollup?hours=6", { cache: "no-store" });
      if (!res.ok) throw new Error("bad");
      setData(await res.json());
      setFailed(false);
      setTick((n) => n + 1);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const stories = useMemo(() => {
    void tick;
    const limit = hours * 60;
    return (data?.stories ?? [])
      .filter((s) => minutesOld(s.latest) <= limit)
      .sort((a, b) => minutesOld(a.latest) - minutesOld(b.latest))
      .slice(0, 12);
  }, [data, hours, tick]);

  return (
    <section className="card accent-card accent-red" aria-labelledby="breaking-h">
      <div className="toolbar">
        <div>
          <h2 id="breaking-h">Breaking now</h2>
          <p className="meta">Newest stories first. A story seen at several outlets is marked, so you can tell what is spreading.</p>
        </div>
        <div className="toolbar-right">
          <div className="subtabs" role="tablist" aria-label="Time window">
            {WINDOWS.map((w) => (
              <button
                key={w.hours}
                role="tab"
                aria-selected={hours === w.hours}
                className={`subtab${hours === w.hours ? " active" : ""}`}
                onClick={() => setHours(w.hours)}
              >
                {w.label}
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => void load()} disabled={loading}>
            <RefreshCcw size={16} className={loading ? "spin" : undefined} /> Refresh
          </button>
        </div>
      </div>

      {failed ? (
        <p className="form-error" role="alert">
          Couldn&apos;t refresh just now.{data ? " Showing the last update." : ""}
        </p>
      ) : null}
      {!data && loading ? <p className="meta">Checking the feeds...</p> : null}
      {data && !stories.length ? (
        <p className="meta">
          Nothing new in the {hours === 1 ? "last hour" : "last 6 hours"}.
          {hours === 1 ? " Try the 6 hour view." : " Quiet stretch, or the outlets have not posted yet."}
        </p>
      ) : null}

      <div className="story-list">
        {stories.map((s) => {
          const mins = minutesOld(s.latest);
          return (
            <div key={s.id} className="breaking-row">
              <div className="breaking-flags">
                {mins <= 15 ? <span className="pill breaking-new">NEW</span> : null}
                {s.outletCount >= 3 ? <span className="pill">{s.outletCount} outlets</span> : null}
              </div>
              <StoryBlock story={s} size="mid" />
            </div>
          );
        })}
      </div>
      {data ? (
        <p className="small section-gap">
          From {data.sourcesOk} of {data.sourcesTotal} outlets. Checks again every 3 minutes while this page is open. Outlets post on their own schedule, so a story can be a few minutes old before it shows up here.
        </p>
      ) : null}
    </section>
  );
}
