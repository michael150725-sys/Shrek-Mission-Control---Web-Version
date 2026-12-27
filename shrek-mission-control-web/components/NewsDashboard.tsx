"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCcw } from "lucide-react";
import type { NewsItem } from "@/lib/types";
import type { Story } from "@/lib/cluster";
import { NEWS_SOURCES } from "@/lib/sources";
import PinButton from "./PinButton";
import { usePins } from "./PinsProvider";
import StoryBlock from "./StoryBlock";

const refreshSeconds = Number(process.env.NEXT_PUBLIC_REFRESH_SECONDS || "900");

type NewsPayload = { generatedAt: string; count: number; items: NewsItem[] };
type RollupPayload = {
  generatedAt: string;
  basedOnCount: number;
  sourcesOk: number;
  sourcesTotal: number;
  stories: Story[];
};

function formatDate(value?: string) {
  if (!value) return "Unknown time";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return date.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function NewsDashboard() {
  const [news, setNews] = useState<NewsPayload | null>(null);
  const [rollup, setRollup] = useState<RollupPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const { pins, ready: pinsReady, error: pinsError } = usePins();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [newsRes, rollupRes] = await Promise.all([
        fetch("/api/news?hours=24", { cache: "no-store" }),
        fetch("/api/rollup?hours=24", { cache: "no-store" }),
      ]);
      if (!newsRes.ok || !rollupRes.ok) throw new Error("refresh failed");
      const [newsJson, rollupJson] = await Promise.all([newsRes.json(), rollupRes.json()]);
      setNews(newsJson);
      setRollup(rollupJson);
      setFailed(false);
    } catch {
      // Keep whatever is already on screen rather than blanking it.
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), refreshSeconds * 1000);
    return () => clearInterval(interval);
  }, [load]);

  const bySource = useMemo(() => {
    const mapped = new Map<string, NewsItem[]>();
    for (const source of NEWS_SOURCES) mapped.set(source.id, []);
    for (const item of news?.items ?? []) {
      const existing = mapped.get(item.sourceId) ?? [];
      existing.push(item);
      mapped.set(item.sourceId, existing);
    }
    return mapped;
  }, [news]);

  const stories = rollup?.stories ?? [];
  const top = stories[0];
  const developing = stories.slice(1, 5);
  const more = stories.slice(5, 12); // 7 max; the rest live in each outlet tile below

  return (
    <div className="stack">
      <section className="card accent-card accent-blue">
        <div className="toolbar">
          <div>
            <h2>24-hour rollup</h2>
            <p className="meta">
              Stories ranked by how many outlets are running them, then by how recent they are. Numbers link to each
              outlet&apos;s article.
            </p>
          </div>
          <div className="toolbar-right">
            <span className="small">Updated {formatDate(rollup?.generatedAt)}</span>
            <button className="btn" onClick={() => void load()} disabled={loading}>
              <RefreshCcw size={16} className={loading ? "spin" : undefined} /> Refresh
            </button>
          </div>
        </div>

        {failed ? (
          <p className="form-error" role="alert">
            Couldn&apos;t refresh just now.{rollup ? " Showing the last update." : ""}
          </p>
        ) : null}

        {!rollup && loading ? <p className="meta">Loading stories...</p> : null}
        {rollup && !stories.length ? <p className="meta">No stories came back from the feeds in the last 24 hours.</p> : null}

        {top ? (
          <>
            <p className="eyebrow">Top story</p>
            <StoryBlock story={top} size="top" />
          </>
        ) : null}

        {developing.length ? (
          <>
            <p className="eyebrow section-gap">Also developing</p>
            <div className="story-list">
              {developing.map((s) => (
                <StoryBlock key={s.id} story={s} size="mid" />
              ))}
            </div>
          </>
        ) : null}

        {more.length ? (
          <>
            <p className="eyebrow section-gap">Other headlines</p>
            <div className="story-list story-list-compact">
              {more.map((s) => (
                <StoryBlock key={s.id} story={s} size="small" />
              ))}
            </div>
          </>
        ) : null}

        {rollup ? (
          <p className="small section-gap">
            Based on {rollup.basedOnCount} articles from {rollup.sourcesOk} of {rollup.sourcesTotal} outlets. Refreshes
            automatically every {refreshSeconds / 60} minutes.
          </p>
        ) : null}
      </section>

      {pinsReady && (pins.length > 0 || pinsError) ? (
        <section className="card accent-card accent-green">
          <div className="toolbar">
            <div>
              <h2>Pinned</h2>
              <p className="meta">Kept until you unpin them, even after they drop off the feeds.</p>
            </div>
            <span className="pill">{pins.length}</span>
          </div>
          {pinsError ? (
            <p className="form-error" role="alert">
              {pinsError}
            </p>
          ) : null}
          <div className="article-scroll pinned-list">
            {pins.map((pin) => (
              <div key={pin.link} className="article-card with-pin">
                <a href={pin.link} target="_blank" rel="noreferrer noopener" className="article-link">
                  <h4>{pin.title}</h4>
                  {pin.summary ? <p>{pin.summary}</p> : null}
                  <p className="small">
                    {pin.source_name ?? "Saved link"}
                    {pin.published_at ? ` · ${formatDate(pin.published_at)}` : ""}
                  </p>
                </a>
                <PinButton
                  item={{
                    link: pin.link,
                    title: pin.title,
                    sourceId: pin.source_id ?? undefined,
                    sourceName: pin.source_name ?? undefined,
                    summary: pin.summary ?? undefined,
                    publishedAt: pin.published_at ?? undefined,
                  }}
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="source-grid">
        {NEWS_SOURCES.map((source) => (
          <article key={source.id} className="card source-tile">
            <div className="source-head source-head-large">
              <a
                href={source.homepage}
                target="_blank"
                rel="noreferrer noopener"
                className="source-link-big"
                aria-label={`Open ${source.name} website`}
                title={`Open ${source.name} website`}
              >
                {source.name} ↗
              </a>
              <span className="small source-count">{(bySource.get(source.id) ?? []).length} items</span>
            </div>
            <div className="article-scroll">
              {(bySource.get(source.id) ?? []).slice(0, 12).map((item) => (
                <div key={`${item.link}-${item.publishedAt}`} className="article-card with-pin">
                  <a href={item.link} target="_blank" rel="noreferrer noopener" className="article-link">
                    <h4>{item.title}</h4>
                    <p>{item.summary || "Open article"}</p>
                    <p className="small">{formatDate(item.publishedAt)}</p>
                  </a>
                  <PinButton
                    item={{
                      link: item.link,
                      title: item.title,
                      sourceId: item.sourceId,
                      sourceName: item.sourceName,
                      summary: item.summary,
                      publishedAt: item.publishedAt,
                    }}
                  />
                </div>
              ))}
              {!loading && (bySource.get(source.id) ?? []).length === 0 && (
                <div className="article-card empty-card">
                  <h4>No current feed items</h4>
                  <p>This outlet didn&apos;t return recent items. It may be down or blocking requests.</p>
                </div>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
