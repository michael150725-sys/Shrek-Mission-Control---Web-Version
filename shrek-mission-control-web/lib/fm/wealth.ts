import { cached } from "./cache";
import { BROWSER_HEADERS, errorCode, getText } from "./http";

// Who holds the country's net worth, from the Federal Reserve's Distributional Financial Accounts,
// pulled through FRED's public CSV downloads. Quarterly, percent of the national total.
export const WEALTH_SERIES = [
  { id: "WFRBST01134", label: "Top 1%" },
  { id: "WFRBSN09161", label: "Next 9% (90th to 99th)" },
  { id: "WFRBSN40188", label: "Middle 40% (50th to 90th)" },
  { id: "WFRBSB50215", label: "Bottom 50%" },
] as const;

export type WealthPoint = { date: string; value: number };
export type WealthSeries = { id: string; label: string; points: WealthPoint[] };

// Reads "date, value" pairs out of whatever FRED sends: the CSV download, the plain-text data file,
// or the HTML table page. Missing values (".") are skipped.
export function parseFredCsv(text: string): WealthPoint[] {
  const out: WealthPoint[] = [];
  const flat = text.replace(/<[^>]*>/g, " ");
  const re = /(\d{4}-\d{2}-\d{2})[,\s]+(-?\d+(?:\.\d+)?)(?![\d:])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(flat))) {
    const value = Number(m[2]);
    if (Number.isFinite(value) && !out.some((p) => p.date === m![1])) out.push({ date: m[1], value: Math.round(value * 10) / 10 });
  }
  return out;
}

// FRED's official data API (api.stlouisfed.org) is meant for servers and answers from Vercel when the
// public website drops the connection. It needs a free key in FRED_API_KEY.
export function parseFredJson(text: string): WealthPoint[] {
  const data = JSON.parse(text) as { observations?: { date: string; value: string }[] };
  const out: WealthPoint[] = [];
  for (const o of data.observations ?? []) {
    const v = Number(o.value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(o.date) && o.value !== "." && Number.isFinite(v)) {
      out.push({ date: o.date, value: Math.round(v * 10) / 10 });
    }
  }
  return out;
}

async function fetchSeries(id: string): Promise<WealthPoint[]> {
  const key = process.env.FRED_API_KEY;
  if (key) {
    try {
      const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${id}&api_key=${encodeURIComponent(key)}&file_type=json&observation_start=1989-01-01`;
      const pts = parseFredJson(await getText(url, { accept: "application/json" }, 25000));
      if (pts.length >= 4) return pts;
    } catch (err) {
      console.error(`FRED API ${id} failed: ${errorCode(err)}`);
    }
  }
  const urls = [
    `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=1989-01-01`,
    `https://fred.stlouisfed.org/data/${id}.txt`,
  ];
  let last: unknown = null;
  for (const url of urls) {
    try {
      const pts = parseFredCsv(await getText(url, BROWSER_HEADERS, 25000));
      if (pts.length >= 4) return pts;
      last = new Error("too_few_points");
    } catch (err) {
      last = err;
    }
  }
  console.error(`FRED series ${id} failed: ${errorCode(last)}`);
  throw last instanceof Error ? last : new Error("fred_failed");
}

export const getWealth = () =>
  cached<WealthSeries[]>("fred:wealth", 3 * 86400, async () =>
    Promise.all(WEALTH_SERIES.map(async (s) => ({ id: s.id, label: s.label, points: await fetchSeries(s.id) }))),
  );
