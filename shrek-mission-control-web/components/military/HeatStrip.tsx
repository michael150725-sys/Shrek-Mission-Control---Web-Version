import { shortDate } from "@/lib/format";
import type { Snap } from "./TrendChart";

const DAYS = 60;

function lastDays(n: number): string[] {
  const out: string[] = [];
  const now = Date.now();
  for (let i = n - 1; i >= 0; i--) out.push(new Date(now - i * 86400000).toISOString().slice(0, 10));
  return out;
}

// One cell per day. Darker means more coverage that day. This is how much the news talked
// about the topic, not how intense the conflict itself is.
export default function HeatStrip({ snaps }: { snaps: Snap[] }) {
  const byDay = new Map(snaps.map((s) => [s.day, s]));
  const days = lastDays(DAYS);
  const max = Math.max(1, ...snaps.map((s) => s.article_count));

  return (
    <div>
      <div className="heat" role="img" aria-label={`Coverage intensity for the last ${DAYS} days. Darker means more articles.`}>
        {days.map((d) => {
          const s = byDay.get(d);
          if (!s) return <span key={d} className="heat-cell empty" title={`${shortDate(d)}: no data recorded`} />;
          const pct = s.article_count === 0 ? 0 : 18 + Math.round(82 * (s.article_count / max));
          return (
            <span
              key={d}
              className="heat-cell"
              style={{ background: pct ? `color-mix(in srgb, var(--accent) ${pct}%, var(--surface-2))` : "var(--surface-2)" }}
              title={`${shortDate(d)}: ${s.article_count} articles`}
            />
          );
        })}
      </div>
      <p className="small heat-legend">
        <span>{shortDate(days[0])}</span>
        <span>Darker = more coverage. Hollow = no data recorded that day.</span>
        <span>{shortDate(days[days.length - 1])}</span>
      </p>
    </div>
  );
}
