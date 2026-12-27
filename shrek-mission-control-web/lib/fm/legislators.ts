import { cached } from "./cache";
import { getJson } from "./http";

export type Chamber = "house" | "senate";
export type Legislator = {
  bioguide: string;
  name: string;
  first: string;
  last: string;
  nickname: string | null;
  party: string; // "Democrat" | "Republican" | "Independent" | other
  partyCode: "D" | "R" | "I";
  state: string;
  district: number | null;
  chamber: Chamber;
  fecIds: string[];
};

type RawLegislator = {
  id?: { bioguide?: string; fec?: string[] };
  name?: { first?: string; last?: string; nickname?: string; official_full?: string };
  terms?: { type?: string; state?: string; district?: number; party?: string }[];
};

const URL = "https://unitedstates.github.io/congress-legislators/legislators-current.json";

function partyCode(p: string): "D" | "R" | "I" {
  if (p.startsWith("Democ")) return "D";
  if (p.startsWith("Republ")) return "R";
  return "I";
}

// Sitting members of Congress, from the public unitedstates/congress-legislators project.
export async function loadLegislators() {
  return cached<Legislator[]>("legislators", 7 * 86400, async () => {
    const raw = await getJson<RawLegislator[]>(URL);
    const out: Legislator[] = [];
    for (const r of raw) {
      const term = r.terms?.[r.terms.length - 1];
      const bioguide = r.id?.bioguide;
      if (!term || !bioguide || !r.name?.last) continue;
      const party = term.party ?? "Independent";
      out.push({
        bioguide,
        name: r.name.official_full ?? `${r.name.first ?? ""} ${r.name.last}`.trim(),
        first: r.name.first ?? "",
        last: r.name.last,
        nickname: r.name.nickname ?? null,
        party,
        partyCode: partyCode(party),
        state: term.state ?? "",
        district: typeof term.district === "number" ? term.district : null,
        chamber: term.type === "sen" ? "senate" : "house",
        fecIds: r.id?.fec ?? [],
      });
    }
    return out;
  });
}

const SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv", "v"]);

function words(s: string): string[] {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s-]/g, " ")
    .replace(/-/g, " ")
    .split(/\s+/)
    .filter((w) => w && !SUFFIXES.has(w));
}

function containsRun(haystack: string[], needle: string[]): boolean {
  if (!needle.length) return false;
  for (let i = 0; i + needle.length <= haystack.length; i++) {
    if (needle.every((w, j) => haystack[i + j] === w)) return true;
  }
  return false;
}

// Bargo gives "CA17" (state plus district) for House members and "CA" for senators.
export function splitState(code: string): { state: string; district: number | null } {
  const m = /^([A-Z]{2})(\d{1,2})?$/.exec(code.trim().toUpperCase());
  if (!m) return { state: code.trim().toUpperCase(), district: null };
  return { state: m[1], district: m[2] !== undefined ? Number(m[2]) : null };
}

// Match a name from the trade data to a sitting member. Needs the same chamber and state, and the
// last name has to appear in the name. A wrong match would pin someone else's trades on a member,
// so when it isn't clear this returns null.
export function matchLegislator(
  name: string,
  stateCode: string,
  chamber: string,
  list: Legislator[],
): Legislator | null {
  const { state, district } = splitState(stateCode);
  const ch: Chamber = chamber.toLowerCase().startsWith("sen") ? "senate" : "house";
  const nameWords = words(name);
  let pool = list.filter((l) => l.chamber === ch && l.state === state && containsRun(nameWords, words(l.last)));
  if (ch === "house" && district !== null && pool.length > 1) {
    const byDistrict = pool.filter((l) => l.district === district);
    if (byDistrict.length) pool = byDistrict;
  }
  if (pool.length === 1) return pool[0];
  if (pool.length > 1) {
    const first = nameWords[0] ?? "";
    const exact = pool.filter((l) => {
      const f = words(l.first)[0] ?? "";
      const nick = l.nickname ? words(l.nickname)[0] ?? "" : "";
      return first && (f === first || nick === first || f.startsWith(first) || first.startsWith(f));
    });
    if (exact.length === 1) return exact[0];
  }
  return null;
}
