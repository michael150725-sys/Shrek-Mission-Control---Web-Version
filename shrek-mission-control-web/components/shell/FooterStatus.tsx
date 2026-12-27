"use client";

import { useEffect, useState } from "react";

type Status = {
  generatedAt: string;
  sourcesOk: number;
  sourcesTotal: number;
  articles24h: number;
  sources: { id: string; name: string; ok: boolean; count: number }[];
};

const refreshSeconds = Number(process.env.NEXT_PUBLIC_REFRESH_SECONDS || "900");

export default function FooterStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/status", { cache: "no-store" });
        if (!res.ok) throw new Error("status failed");
        const json = (await res.json()) as Status;
        if (!cancelled) {
          setStatus(json);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    };
    void load();
    const id = setInterval(() => void load(), refreshSeconds * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  if (failed && !status) return <p className="feed-status small">Feed status unavailable right now.</p>;
  if (!status) return <p className="feed-status small">Checking feeds...</p>;

  const down = status.sources.filter((s) => !s.ok).map((s) => s.name);
  const healthy = status.sourcesOk === status.sourcesTotal;
  return (
    <p className="feed-status small">
      <span className={healthy ? "dot dot-ok" : "dot dot-warn"} aria-hidden />
      {status.sourcesOk} of {status.sourcesTotal} sources responding
      {down.length ? ` (not responding: ${down.join(", ")})` : ""} · {status.articles24h} articles in the last 24 hours ·
      checked {new Date(status.generatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
    </p>
  );
}
