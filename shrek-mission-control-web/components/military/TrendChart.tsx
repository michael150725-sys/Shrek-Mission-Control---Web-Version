"use client";

import { useRef, useState } from "react";
import { shortDate } from "@/lib/format";

export type Snap = {
  day: string;
  article_count: number;
  outlet_count: number;
  top_headline: string | null;
  top_link: string | null;
  top_outlets: number;
  starred: boolean;
  annotation: string;
};

const W = 600;
const H = 190;
const PAD = { l: 34, r: 12, t: 12, b: 26 };

function niceMax(v: number) {
  if (v <= 4) return 4;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / pow) * pow;
}

// One line, one series: how many matching articles were seen each day.
export default function TrendChart({ snaps }: { snaps: Snap[] }) {
  const data = snaps.slice(-30);
  const [hover, setHover] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  if (data.length < 2) {
    return <p className="meta">Not enough history for a trend line yet. A new point is added each day.</p>;
  }

  const max = niceMax(Math.max(...data.map((d) => d.article_count), 1));
  const x = (i: number) => PAD.l + (i / (data.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.article_count).toFixed(1)}`).join(" ");
  const ticks = [0, max / 2, max];
  const active = hover !== null ? data[hover] : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const idx = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (data.length - 1));
    setHover(Math.min(data.length - 1, Math.max(0, idx)));
  };

  return (
    <div className="chart" ref={wrap}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Coverage trend, articles per day, ${shortDate(data[0].day)} to ${shortDate(data[data.length - 1].day)}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth="1" />
            <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" className="axis-text">
              {Math.round(t)}
            </text>
          </g>
        ))}
        <text x={PAD.l} y={H - 6} className="axis-text">
          {shortDate(data[0].day)}
        </text>
        <text x={W - PAD.r} y={H - 6} textAnchor="end" className="axis-text">
          {shortDate(data[data.length - 1].day)}
        </text>
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {active && hover !== null ? (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(active.article_count)} r="5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
          </g>
        ) : (
          <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].article_count)} r="4" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
        )}
      </svg>
      {active && hover !== null ? (
        <div className="chart-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <strong>{shortDate(active.day)}</strong>
          <span>
            {active.article_count} articles from {active.outlet_count} outlets
          </span>
        </div>
      ) : null}
      <details className="table-view">
        <summary>View as table</summary>
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th>Articles</th>
              <th>Outlets</th>
            </tr>
          </thead>
          <tbody>
            {[...data].reverse().map((d) => (
              <tr key={d.day}>
                <td>{shortDate(d.day)}</td>
                <td>{d.article_count}</td>
                <td>{d.outlet_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
