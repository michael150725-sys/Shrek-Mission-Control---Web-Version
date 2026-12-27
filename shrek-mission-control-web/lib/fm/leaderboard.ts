import { getBargoMembers, type BargoMember } from "./bargo";
import { loadLegislators, matchLegislator, type Chamber } from "./legislators";

export type Trader = {
  bioguide: string;
  name: string;
  party: string;
  partyCode: "D" | "R" | "I";
  state: string;
  district: number | null;
  chamber: Chamber;
  trades: number;
  buys: number;
  sells: number;
  lastTrade: string | null;
  slug: string;
};

export type Leaderboard = {
  democrats: Trader[];
  republicans: Trader[];
  others: Trader[];
  unmatched: number;
  stale: boolean;
  fetchedAt: string;
};

export type ChamberFilter = Chamber | "all";

// Top 5 per party by number of disclosed trades in the last 3 months. Picked by the data,
// not by anyone's judgment about who matters.
export async function buildLeaderboard(chamber: ChamberFilter): Promise<Leaderboard> {
  const [members, legislators] = await Promise.all([getBargoMembers(), loadLegislators()]);
  const traders: Trader[] = [];
  let unmatched = 0;
  for (const m of members.data as BargoMember[]) {
    const leg = matchLegislator(m.member, m.state, m.chamber, legislators.data);
    if (!leg) {
      unmatched++;
      continue;
    }
    if (chamber !== "all" && leg.chamber !== chamber) continue;
    traders.push({
      bioguide: leg.bioguide,
      name: leg.name,
      party: leg.party,
      partyCode: leg.partyCode,
      state: leg.state,
      district: leg.district,
      chamber: leg.chamber,
      trades: m.trades,
      buys: m.buys,
      sells: m.sells,
      lastTrade: m.last_trade,
      slug: m.member_slug,
    });
  }
  traders.sort((a, b) => b.trades - a.trades);
  const pick = (code: "D" | "R" | "I", n: number) => traders.filter((t) => t.partyCode === code).slice(0, n);
  return {
    democrats: pick("D", 5),
    republicans: pick("R", 5),
    others: pick("I", 3),
    unmatched,
    stale: members.stale || legislators.stale,
    fetchedAt: members.fetchedAt,
  };
}
