import { cached } from "./cache";
import { getJson } from "./http";

// Campaign money, from the Federal Election Commission's public API (api.open.fec.gov).
// A free key (FEC_API_KEY) gives 1,000 calls an hour. Without one the shared DEMO_KEY is used,
// which allows about 30 an hour, so the site caches hard either way.
const BASE = "https://api.open.fec.gov/v1";

const get = <T>(path: string, params: Record<string, string | number | boolean> = {}) => {
  const qs = new URLSearchParams({
    api_key: process.env.FEC_API_KEY || "DEMO_KEY",
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
  });
  return getJson<T>(`${BASE}${path}?${qs.toString()}`);
};

export type FecCycle = {
  year: number;
  receipts: number | null;
  disbursements: number | null;
  cashOnHand: number | null;
  individual: number | null;
  committees: number | null; // from PACs and other committees
  coverageEnd: string | null;
  report: string | null;
};

export type FecSummary = {
  candidateId: string;
  committeeId: string | null;
  committeeName: string | null;
  cycles: FecCycle[];
  employers: { employer: string; total: number; count: number }[];
  employerYear: number | null;
  usingDemoKey: boolean;
};

type TotalsRes = {
  results?: {
    candidate_election_year?: number;
    receipts?: number;
    disbursements?: number;
    last_cash_on_hand_end_period?: number;
    individual_contributions?: number;
    other_political_committee_contributions?: number;
    coverage_end_date?: string;
    last_report_type_full?: string;
  }[];
};
type CommitteesRes = { results?: { committee_id?: string; name?: string }[] };
type EmployerRes = { results?: { employer?: string; total?: number; count?: number }[] };

// Blank and placeholder employers say nothing about who is giving, so they are left out.
export const NOT_INFORMATIVE = /^(n\/?a|none|not employed|retired|self[- ]?employed|self|homemaker|unemployed|information requested.*|requested|refused|student|---?)$/i;

// A member can have several FEC candidate IDs over a career (House run, Senate run). Use the one
// that matches their current chamber, newest first.
export function pickCandidateId(fecIds: string[], chamber: "house" | "senate"): string | null {
  const letter = chamber === "senate" ? "S" : "H";
  const matching = fecIds.filter((id) => id.startsWith(letter));
  return matching[matching.length - 1] ?? fecIds[fecIds.length - 1] ?? null;
}

export const getFecSummary = (candidateId: string) =>
  cached<FecSummary>(`fec:${candidateId}`, 12 * 3600, async () => {
    const totals = await get<TotalsRes>(`/candidate/${candidateId}/totals/`, {
      sort: "-candidate_election_year",
      per_page: 4,
      election_full: true,
    });
    const cycles: FecCycle[] = (totals.results ?? []).map((r) => ({
      year: r.candidate_election_year ?? 0,
      receipts: r.receipts ?? null,
      disbursements: r.disbursements ?? null,
      cashOnHand: r.last_cash_on_hand_end_period ?? null,
      individual: r.individual_contributions ?? null,
      committees: r.other_political_committee_contributions ?? null,
      coverageEnd: r.coverage_end_date ? r.coverage_end_date.slice(0, 10) : null,
      report: r.last_report_type_full ?? null,
    }));

    let committeeId: string | null = null;
    let committeeName: string | null = null;
    let employers: FecSummary["employers"] = [];
    let employerYear: number | null = null;
    try {
      const com = await get<CommitteesRes>(`/candidate/${candidateId}/committees/`, { designation: "P", per_page: 1 });
      committeeId = com.results?.[0]?.committee_id ?? null;
      committeeName = com.results?.[0]?.name ?? null;
      employerYear = cycles[0]?.year || null;
      if (committeeId && employerYear) {
        const emp = await get<EmployerRes>("/schedules/schedule_a/by_employer/", {
          committee_id: committeeId,
          cycle: employerYear,
          sort: "-total",
          per_page: 30,
        });
        employers = (emp.results ?? [])
          .filter((e) => e.employer && !NOT_INFORMATIVE.test(e.employer.trim()))
          .slice(0, 8)
          .map((e) => ({ employer: e.employer as string, total: e.total ?? 0, count: e.count ?? 0 }));
      }
    } catch {
      // Totals are the main event. Donor detail is a bonus and can fail on its own.
    }

    return {
      candidateId,
      committeeId,
      committeeName,
      cycles,
      employers,
      employerYear,
      usingDemoKey: !process.env.FEC_API_KEY,
    };
  });
