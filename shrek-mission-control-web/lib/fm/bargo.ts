import { cached } from "./cache";
import { HttpError, getJson } from "./http";
import { etDay, addDays } from "../format";

// Congressional trade disclosures, via Bargo (https://www.bargo.ai). Their free API covers about the
// last 3 months and requires a visible credit link wherever the data shows. Responses are cached
// for hours so the site stays inside their daily limits.
const BASE = "https://www.bargo.ai/free-apis/congress/v1";

export type BargoTrade = {
  member: string;
  member_slug: string;
  chamber: string;
  state: string;
  ticker: string | null;
  asset: string | null;
  type: string | null;
  amount_low: number | null;
  amount_high: number | null;
  amount_range: string | null;
  transaction_date: string | null;
  disclosure_date: string | null;
  perf_pct: number | null;
  filing_portal: string | null;
};

export type BargoMember = {
  member: string;
  member_slug: string;
  chamber: string;
  state: string;
  trades: number;
  buys: number;
  sells: number;
  last_trade: string | null;
};

export type BargoMemberDetail = {
  stats: { trades: number; buys: number; sells: number; last_trade: string | null };
  trades: BargoTrade[];
};

function headers(): Record<string, string> {
  const key = process.env.BARGO_API_KEY;
  // Bargo's docs don't say which header carries the key, so both common forms are sent.
  return key ? { authorization: `Bearer ${key}`, "x-api-key": key } : {};
}

const get = <T>(path: string, params: Record<string, string | number> = {}) => {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  return getJson<T>(`${BASE}${path}${qs ? `?${qs}` : ""}`, headers());
};

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,80}$/;

// Most active traders over the last 3 months, both chambers.
export const getBargoMembers = () =>
  cached<BargoMember[]>("bargo:members", 23 * 3600, async () => {
    const res = await get<{ members?: BargoMember[] }>("/members", { limit: 100 });
    return Array.isArray(res.members) ? res.members : [];
  });

export const getBargoMember = (slug: string) =>
  cached<BargoMemberDetail | null>(`bargo:member:${slug}`, 23 * 3600, async () => {
    try {
      const res = await get<{ stats?: BargoMemberDetail["stats"]; trades?: BargoTrade[] }>(`/members/${slug}`);
      const trades = Array.isArray(res.trades) ? res.trades : [];
      return {
        stats: res.stats ?? {
          trades: trades.length,
          buys: trades.filter((t) => t.type === "purchase").length,
          sells: trades.filter((t) => t.type?.startsWith("sale")).length,
          last_trade: trades[0]?.transaction_date ?? null,
        },
        trades,
      };
    } catch (err) {
      if (err instanceof HttpError && err.status === 404) return null;
      throw err;
    }
  });

export type RecentTrades = { count: number; capped: boolean; since: string };

// "New this week": trades whose paperwork was filed in the last 7 days.
export const getRecentTradeCount = () =>
  cached<RecentTrades>("bargo:recent7", 12 * 3600, async () => {
    const today = etDay();
    const since = addDays(today, -7);
    const res = await get<{ trades?: BargoTrade[] }>("/trades", { limit: 100, from: addDays(today, -30) });
    const rows = Array.isArray(res.trades) ? res.trades : [];
    const recent = rows.filter((t) => t.disclosure_date && t.disclosure_date >= since);
    return { count: recent.length, capped: rows.length >= 100 && recent.length === rows.length, since };
  });
