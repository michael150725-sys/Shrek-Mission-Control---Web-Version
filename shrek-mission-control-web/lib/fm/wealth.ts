import { cached } from "./cache";
import { getText } from "./http";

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

// FRED CSVs have a header line, then "date,value" rows. Missing values are ".".
export function parseFredCsv(csv: string): WealthPoint[] {
  const out: WealthPoint[] = [];
  const lines = csv.trim().split(/\r?\n/);
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(",");
    if (parts.length < 2) continue;
    const date = parts[0].trim();
    const value = Number(parts[parts.length - 1]);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(value) && parts[parts.length - 1].trim() !== ".") {
      out.push({ date, value });
    }
  }
  return out;
}

export const getWealth = () =>
  cached<WealthSeries[]>("fred:wealth", 3 * 86400, async () => {
    const all = await Promise.all(
      WEALTH_SERIES.map(async (s) => {
        const csv = await getText(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${s.id}&cosd=1989-01-01`);
        return { id: s.id, label: s.label, points: parseFredCsv(csv) };
      }),
    );
    if (all.some((s) => s.points.length < 4)) throw new Error("wealth_parse");
    return all;
  });
