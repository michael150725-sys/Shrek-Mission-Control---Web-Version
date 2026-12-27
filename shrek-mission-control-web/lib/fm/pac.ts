import { cached } from "./cache";
import { latestCycle } from "./fec";
import { getJson } from "./http";
import { loadLegislators, type Legislator } from "./legislators";

// Who in Congress took in the most money from PACs and other committees this cycle, from the FEC's
// candidate totals. The FEC cannot sort by PAC money, so this reads the biggest campaigns by total
// raised (300 House, 200 Senate) and ranks those. PAC-heavy campaigns are almost always among them.
const BASE = "https://api.open.fec.gov/v1";

type TotalsRow = {
  candidate_id?: string;
  receipts?: number;
  individual_contributions?: number;
  other_political_committee_contributions?: number;
};

export type PacLeader = {
  bioguide: string;
  name: string;
  partyCode: "D" | "R" | "I";
  state: string;
  district: number | null;
  chamber: "house" | "senate";
  pac: number;
  receipts: number;
  share: number; // PAC money as a fraction of everything raised
};

export type PacLeaders = {
  cycle: number;
  house: PacLeader[];
  senate: PacLeader[];
  usingDemoKey: boolean;
};

const page = (office: "H" | "S", cycle: number, n: number) => {
  const qs = new URLSearchParams({
    api_key: process.env.FEC_API_KEY || "DEMO_KEY",
    election_year: String(cycle),
    election_full: "false",
    office,
    sort: "-receipts",
    sort_hide_null: "true",
    is_active_candidate: "true",
    has_raised_funds: "true",
    per_page: "100",
    page: String(n),
  });
  return getJson<{ results?: TotalsRow[] }>(`${BASE}/candidates/totals/?${qs.toString()}`).then((r) => r.results ?? []);
};

export function rankPacLeaders(rows: TotalsRow[], byFecId: Map<string, Legislator>, chamber: "house" | "senate", top = 5): PacLeader[] {
  const seen = new Set<string>();
  const out: PacLeader[] = [];
  for (const r of rows) {
    const leg = r.candidate_id ? byFecId.get(r.candidate_id) : undefined;
    const pac = r.other_political_committee_contributions ?? 0;
    const receipts = r.receipts ?? 0;
    if (!leg || leg.chamber !== chamber || seen.has(leg.bioguide) || !(pac > 0) || !(receipts > 0)) continue;
    seen.add(leg.bioguide);
    out.push({
      bioguide: leg.bioguide,
      name: leg.name,
      partyCode: leg.partyCode,
      state: leg.state,
      district: leg.district,
      chamber,
      pac,
      receipts,
      share: pac / receipts,
    });
  }
  return out.sort((a, b) => b.pac - a.pac).slice(0, top);
}

export const getPacLeaders = () => {
  const cycle = latestCycle();
  return cached<PacLeaders>(`fec:pacleaders:${cycle}`, 12 * 3600, async () => {
    const [legislators, h1, h2, h3, s1, s2] = await Promise.all([
      loadLegislators(),
      page("H", cycle, 1),
      page("H", cycle, 2),
      page("H", cycle, 3),
      page("S", cycle, 1),
      page("S", cycle, 2),
    ]);
    const byFecId = new Map<string, Legislator>();
    for (const l of legislators.data) for (const id of l.fecIds) byFecId.set(id, l);
    return {
      cycle,
      house: rankPacLeaders([...h1, ...h2, ...h3], byFecId, "house"),
      senate: rankPacLeaders([...s1, ...s2], byFecId, "senate"),
      usingDemoKey: !process.env.FEC_API_KEY,
    };
  });
};
