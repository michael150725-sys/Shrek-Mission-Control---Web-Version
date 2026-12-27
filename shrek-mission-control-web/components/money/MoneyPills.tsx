"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { quarterLabel, shortDate } from "@/lib/format";

type Slot<T> = { ok: true; value: T; stale: boolean } | { ok: false; reason: "no_key" | "unavailable" };
type Pills = {
  debt: Slot<{ date: string; amount: number; previous: number | null }>;
  markets: Slot<{ symbol: string; label: string; price: number; changePct: number }[]>;
  top1: Slot<{ date: string; value: number; previous: number | null }>;
  trades: Slot<{ count: number; capped: boolean; since: string }>;
};

export default function MoneyPills() {
  const [p, setP] = useState<Pills | null>(null);

  useEffect(() => {
    let off = false;
    const load = () =>
      fetch("/api/money/pills")
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((j) => !off && setP(j))
        .catch(() => {});
    load();
    const t = setInterval(load, 10 * 60 * 1000);
    return () => {
      off = true;
      clearInterval(t);
    };
  }, []);

  if (!p) return <div className="money-pills" aria-busy="true" />;

  return (
    <div className="money-pills" role="region" aria-label="Quick numbers">
      {p.debt.ok ? (
        <span className="mp" title={`Total public debt outstanding, ${shortDate(p.debt.value.date)}. Source: U.S. Treasury.`}>
          <span className="mp-k">National debt</span>
          <span className="mp-v">${(p.debt.value.amount / 1e12).toFixed(2)} trillion</span>
          {p.debt.value.previous !== null ? (
            <span className={`mp-d ${p.debt.value.amount >= p.debt.value.previous ? "down" : "up"}`}>
              {p.debt.value.amount >= p.debt.value.previous ? "▲" : "▼"} ${Math.abs((p.debt.value.amount - p.debt.value.previous) / 1e9).toFixed(1)}B
            </span>
          ) : null}
        </span>
      ) : (
        <span className="mp muted"><span className="mp-k">National debt</span><span className="mp-v">unavailable</span></span>
      )}

      {p.markets.ok ? (
        p.markets.value.map((m) => (
          <span key={m.symbol} className="mp" title={`${m.symbol} fund, a stand-in for the ${m.label}. ${m.price.toFixed(2)}`}>
            <span className="mp-k">{m.label}</span>
            <span className={`mp-v ${m.changePct >= 0 ? "up" : "down"}`}>
              {m.changePct >= 0 ? "▲" : "▼"} {Math.abs(m.changePct).toFixed(2)}%
            </span>
          </span>
        ))
      ) : (
        <span className="mp muted" title={p.markets.reason === "no_key" ? "Add a free Finnhub key in Vercel to turn these on." : "Market data is unavailable right now."}>
          <span className="mp-k">Markets</span>
          <span className="mp-v">{p.markets.reason === "no_key" ? "not set up" : "unavailable"}</span>
        </span>
      )}

      {p.top1.ok ? (
        <span className="mp" title="Share of U.S. net worth held by the top 1%. Source: Federal Reserve.">
          <span className="mp-k">Top 1% hold</span>
          <span className="mp-v">{p.top1.value.value.toFixed(1)}%</span>
          <span className="mp-d">{quarterLabel(p.top1.value.date)}</span>
        </span>
      ) : (
        <span className="mp muted"><span className="mp-k">Top 1% hold</span><span className="mp-v">unavailable</span></span>
      )}

      {p.trades.ok ? (
        <Link href="/money" className="mp link" title="Stock trades members of Congress filed disclosures for in the last 7 days. Opens Follow the Money.">
          <span className="mp-k">New congressional trades this week</span>
          <span className="mp-v">{p.trades.value.count}{p.trades.value.capped ? "+" : ""}</span>
        </Link>
      ) : (
        <span className="mp muted"><span className="mp-k">Congressional trades this week</span><span className="mp-v">unavailable</span></span>
      )}

      <span className="mp-credit">
        Trades via{" "}
        <a href="https://www.bargo.ai" target="_blank" rel="noopener noreferrer">
          Bargo
        </a>
      </span>
    </div>
  );
}
