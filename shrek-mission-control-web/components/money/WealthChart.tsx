"use client";

import { useEffect, useRef, useState } from "react";
import { quarterLabel } from "@/lib/format";

type Point = { date: string; value: number };
type Series = { id: string; label: string; points: Point[] };

const H = 300;
const COLORS = ["var(--viz-1)", "var(--viz-2)", "var(--viz-3)", "var(--viz-4)"];

export default function WealthChart() {
  const [series, setSeries] = useState<Series[] | null>(null);
  const [error, setError] = useState(false);
  const [stale, setStale] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const f = () => setNarrow(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  useEffect(() => {
    let off = false;
    fetch("/api/money/wealth")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => {
        if (off) return;
        setSeries(j.series);
        setStale(Boolean(j.stale));
      })
      .catch(() => !off && setError(true));
    return () => {
      off = true;
    };
  }, []);

  if (error) return <p className="meta">The wealth chart could not load right now. It will retry the next time you open this page.</p>;
  if (!series) return <p className="meta">Loading the Federal Reserve data...</p>;

  // Phones get a narrower drawing with no end labels (the legend names the lines), so text stays readable.
  const W = narrow ? 360 : 720;
  const PAD = narrow ? { l: 34, r: 10, t: 14, b: 28 } : { l: 38, r: 160, t: 14, b: 28 };

  // All four series share the same quarters. Trim to the shortest in case one lags.
  const n = Math.min(...series.map((s) => s.points.length));
  const pts = series.map((s) => s.points.slice(-n));
  const dates = pts[0].map((p) => p.date);
  const maxVal = Math.max(...pts.flat().map((p) => p.value));
  const ymax = Math.ceil((maxVal + 1) / 10) * 10;
  const x = (i: number) => PAD.l + (i / (n - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / ymax) * (H - PAD.t - PAD.b);

  // End labels, nudged apart so they never overlap.
  const ends = pts.map((p, si) => ({ si, y: y(p[n - 1].value), v: p[n - 1].value }));
  const sorted = [...ends].sort((a, b) => a.y - b.y);
  for (let i = 1; i < sorted.length; i++) if (sorted[i].y - sorted[i - 1].y < 15) sorted[i].y = sorted[i - 1].y + 15;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const idx = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, idx)));
  };

  const yearTicks: number[] = [];
  dates.forEach((d, i) => {
    const yr = Number(d.slice(0, 4));
    if (yr % (narrow ? 10 : 5) === 0 && (i === 0 || dates[i - 1].slice(0, 4) !== d.slice(0, 4))) yearTicks.push(i);
  });

  return (
    <div className="chart wealth" ref={wrap}>
      <ul className="legend" aria-label="Legend">
        {series.map((s, i) => (
          <li key={s.id}>
            <span className="swatch" style={{ background: COLORS[i] }} aria-hidden />
            {s.label}
          </li>
        ))}
      </ul>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Share of U.S. net worth by wealth group, ${quarterLabel(dates[0])} to ${quarterLabel(dates[n - 1])}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {[0, ymax / 2, ymax].map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth="1" />
            <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" className="axis-text">
              {t}%
            </text>
          </g>
        ))}
        {yearTicks.map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="axis-text">
            {dates[i].slice(0, 4)}
          </text>
        ))}
        {pts.map((p, si) => (
          <path
            key={series[si].id}
            d={p.map((pt, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(pt.value).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={COLORS[si]}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {!narrow && sorted.map((e) => (
          <text key={e.si} x={W - PAD.r + 8} y={e.y + 4} className="end-label">
            <tspan>{series[e.si].label.split(" (")[0]}</tspan>
            <tspan dx="6" className="end-value">
              {e.v.toFixed(1)}%
            </tspan>
          </text>
        ))}
        {hover !== null ? (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 3" />
            {pts.map((p, si) => (
              <circle key={si} cx={x(hover)} cy={y(p[hover].value)} r="4" fill={COLORS[si]} stroke="var(--surface)" strokeWidth="2" />
            ))}
          </g>
        ) : null}
      </svg>
      {hover !== null ? (
        <div className="chart-tip" style={{ left: `${Math.min(80, Math.max(12, (x(hover) / W) * 100))}%` }}>
          <strong>{quarterLabel(dates[hover])}</strong>
          {series.map((s, si) => (
            <span key={s.id}>
              {s.label.split(" (")[0]}: {pts[si][hover].value.toFixed(1)}%
            </span>
          ))}
        </div>
      ) : null}
      <p className="meta small">
        Share of all U.S. household net worth. Source: Federal Reserve Distributional Financial Accounts, through FRED. Latest quarter: {quarterLabel(dates[n - 1])}.
        {stale ? " Showing the last saved copy because the source did not respond." : ""}
      </p>
      <p className="meta small">This product uses the FRED&reg; API but is not endorsed or certified by the Federal Reserve Bank of St. Louis.</p>
      <details className="table-view">
        <summary>View as table</summary>
        <table>
          <thead>
            <tr>
              <th>Quarter</th>
              {series.map((s) => (
                <th key={s.id}>{s.label.split(" (")[0]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...dates.keys()]
              .reverse()
              .slice(0, 24)
              .map((i) => (
                <tr key={dates[i]}>
                  <td>{quarterLabel(dates[i])}</td>
                  {pts.map((p, si) => (
                    <td key={si}>{p[i].value.toFixed(1)}%</td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
