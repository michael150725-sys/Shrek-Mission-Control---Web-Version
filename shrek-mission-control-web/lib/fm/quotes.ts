import { cached } from "./cache";
import { getJson } from "./http";

// Market arrows. Finnhub's free plan covers US stocks and ETFs but not index values, so these
// track the three big index funds. They move almost exactly with the indexes. Needs FINNHUB_API_KEY.
export const MARKETS = [
  { symbol: "SPY", label: "S&P 500" },
  { symbol: "DIA", label: "Dow" },
  { symbol: "QQQ", label: "Nasdaq" },
] as const;

export type Quote = { symbol: string; label: string; price: number; changePct: number };

type FinnhubQuote = { c?: number; dp?: number | null };

export const hasQuoteKey = () => Boolean(process.env.FINNHUB_API_KEY);

export const getQuotes = () =>
  cached<Quote[]>("finnhub:quotes", 5 * 60, async () => {
    const key = process.env.FINNHUB_API_KEY;
    if (!key) throw new Error("no_key");
    const rows = await Promise.all(
      MARKETS.map(async (m) => {
        const q = await getJson<FinnhubQuote>(`https://finnhub.io/api/v1/quote?symbol=${m.symbol}`, { "x-finnhub-token": key });
        if (typeof q.c !== "number" || q.c <= 0 || typeof q.dp !== "number") throw new Error("quote_parse");
        return { symbol: m.symbol, label: m.label, price: q.c, changePct: q.dp };
      }),
    );
    return rows;
  });
