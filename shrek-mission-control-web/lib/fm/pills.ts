import { getRecentTradeCount, type RecentTrades } from "./bargo";
import { getDebt, type Debt } from "./treasury";
import { getQuotes, hasQuoteKey, type Quote } from "./quotes";
import { getWealth } from "./wealth";

type Slot<T> = { ok: true; value: T; stale: boolean } | { ok: false; reason: "no_key" | "unavailable" };

export type Pills = {
  debt: Slot<Debt>;
  markets: Slot<Quote[]>;
  top1: Slot<{ date: string; value: number; previous: number | null }>;
  trades: Slot<RecentTrades>;
};

async function slot<T>(fn: () => Promise<{ data: T; stale: boolean }>): Promise<Slot<T>> {
  try {
    const r = await fn();
    return { ok: true, value: r.data, stale: r.stale };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

// Each pill loads on its own, so one failing source never takes the others down.
export async function getPills(): Promise<Pills> {
  const [debt, markets, top1, trades] = await Promise.all([
    slot(getDebt),
    hasQuoteKey() ? slot(getQuotes) : Promise.resolve<Slot<Quote[]>>({ ok: false, reason: "no_key" }),
    slot(async () => {
      const w = await getWealth();
      const pts = w.data[0].points;
      const last = pts[pts.length - 1];
      return { data: { date: last.date, value: last.value, previous: pts[pts.length - 2]?.value ?? null }, stale: w.stale };
    }),
    slot(getRecentTradeCount),
  ]);
  return { debt, markets, top1, trades };
}
