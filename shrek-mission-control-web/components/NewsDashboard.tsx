"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCcw } from "lucide-react";
import type { NewsItem } from "@/lib/types";
import { NEWS_SOURCES } from "@/lib/sources";

const refreshSeconds = Number(process.env.NEXT_PUBLIC_REFRESH_SECONDS || "900");

type NewsPayload = { generatedAt: string; count: number; items: NewsItem[] };
type SummaryPayload = {
  generatedAt: string;
  summary: string;
  basedOnCount: number;
};

function formatDate(value?: string) {
  if (!value) return "Unknown time";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return date.toLocaleString();
}

export default function NewsDashboard() {
  const [news, setNews] = useState<NewsPayload | null>(null);
  const [summary, setSummary] = useState<SummaryPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [newsRes, summaryRes] = await Promise.all([
        fetch("/api/news?hours=24", { cache: "no-store" }),
        fetch("/api/summary?hours=24", { cache: "no-store" }),
      ]);

      if (!newsRes.ok || !summaryRes.ok) {
        throw new Error("Failed to refresh dashboard data");
      }

      const [newsJson, summaryJson] = await Promise.all([
        newsRes.json(),
        summaryRes.json(),
      ]);
      setNews(newsJson);
      setSummary(summaryJson);
    } catch {
      setNews({ generatedAt: new Date().toISOString(), count: 0, items: [] });
      setSummary({ generatedAt: new Date().toISOString(), summary: "Unable to load summary right now.", basedOnCount: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), refreshSeconds * 1000);
    return () => clearInterval(interval);
  }, []);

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

  return (
    <div className="stack">
      <section className="grid-main">
        <div className="card accent-card accent-blue">
          <div className="toolbar">
            <div>
              <h2>24-hour U.S. politics and world-event summary</h2>
              <p className="meta">
                AI-style rollup of the major developments your feed set surfaced
                in the past day.
              </p>
            </div>
            <button className="btn" onClick={() => void load()}>
              <RefreshCcw size={16} /> Refresh
            </button>
          </div>
          <div className="summary-box">
            {loading
              ? "Loading summary..."
              : (summary?.summary ?? "No summary available.")}
          </div>
          <p className="small">
            Based on {summary?.basedOnCount ?? 0} articles. Last updated{" "}
            {formatDate(summary?.generatedAt)}.
          </p>
        </div>

        <div className="card accent-card accent-green">
          <h2>Feed status</h2>
          <p className="meta">
            The dashboard is using server-side feed fetching so the browser does
            not get blocked by the usual cross-site mess. Tiny web goblins hate
            that.
          </p>
          <div className="stack">
            <div>
              <div className="pill">
                {news?.count ?? 0} articles in last 24 hours
              </div>
            </div>
            <div>
              <h3>Included sources</h3>
              <p className="small">
                The Hill, Al Jazeera, ABC News, NBC News, AP News, POLITICO,
                Axios.
              </p>
            </div>
            <div>
              <h3>Refresh cadence</h3>
              <p className="small">
                Automatic refresh every {refreshSeconds / 60} minutes. Use the
                button above to refresh immediately.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="source-grid">
        {NEWS_SOURCES.map((source) => (
          <article key={source.id} className="card source-tile">
            <div className="source-head source-head-large">
              <a
                href={source.homepage}
                target="_blank"
                rel="noreferrer"
                className="source-link-big"
                aria-label={`Open ${source.name} website`}
                title={`Open ${source.name} website`}
              >
                {source.name} ↗
              </a>
              <span className="small source-count">
                {(bySource.get(source.id) ?? []).length} items
              </span>
            </div>
            <div className="article-scroll">
              {(bySource.get(source.id) ?? []).slice(0, 12).map((item) => (
                <a
                  key={`${item.link}-${item.publishedAt}`}
                  href={item.link}
                  target="_blank"
                  rel="noreferrer"
                  className="article-card"
                >
                  <h4>{item.title}</h4>
                  <p>{item.summary || "Open article"}</p>
                  <p className="small">{formatDate(item.publishedAt)}</p>
                </a>
              ))}
              {!loading && (bySource.get(source.id) ?? []).length === 0 && (
                <div className="article-card empty-card">
                  <h4>No current feed items</h4>
                  <p>
                    That source did not return recent RSS items in this starter
                    build.
                  </p>
                </div>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
