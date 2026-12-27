import { getBargoMember, getBargoMembers, SLUG_RE, type BargoMemberDetail } from "./bargo";
import { getFecSummary, pickCandidateId, type FecSummary } from "./fec";
import { loadLegislators, matchLegislator, type Legislator } from "./legislators";

export const BIOGUIDE_RE = /^[A-Z]\d{6}$/;

export type MemberProfile = {
  member: Legislator;
  trades:
    | { status: "ok"; stale: boolean; detail: BargoMemberDetail }
    | { status: "none" }
    | { status: "error" };
  fec:
    | { status: "ok"; stale: boolean; summary: FecSummary }
    | { status: "none" }
    | { status: "error" };
  links: { label: string; href: string }[];
};

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

async function findTrades(leg: Legislator): Promise<MemberProfile["trades"]> {
  const slugs: string[] = [];
  try {
    const list = await getBargoMembers();
    const hit = list.data.find((m) => matchLegislator(m.member, m.state, m.chamber, [leg])?.bioguide === leg.bioguide);
    if (hit?.member_slug) slugs.push(hit.member_slug);
  } catch {
    // Fall back to guessing the slug from the name.
  }
  // Members outside the busiest 100 traders: Bargo slugs look like "first-last".
  for (const guess of [slugify(`${leg.first} ${leg.last}`), leg.nickname ? slugify(`${leg.nickname} ${leg.last}`) : ""]) {
    if (guess && !slugs.includes(guess)) slugs.push(guess);
  }
  let sawError = false;
  for (const slug of slugs.filter((s) => SLUG_RE.test(s))) {
    try {
      const r = await getBargoMember(slug);
      if (r.data) return { status: "ok", stale: r.stale, detail: r.data };
    } catch {
      sawError = true;
    }
  }
  return sawError ? { status: "error" } : { status: "none" };
}

async function findFec(leg: Legislator): Promise<MemberProfile["fec"]> {
  const id = pickCandidateId(leg.fecIds, leg.chamber);
  if (!id) return { status: "none" };
  try {
    const r = await getFecSummary(id);
    return { status: "ok", stale: r.stale, summary: r.data };
  } catch {
    return { status: "error" };
  }
}

export async function buildMemberProfile(bioguide: string): Promise<MemberProfile | null> {
  const legs = await loadLegislators();
  const member = legs.data.find((l) => l.bioguide === bioguide);
  if (!member) return null;
  const [trades, fec] = await Promise.all([findTrades(member), findFec(member)]);
  const fecId = pickCandidateId(member.fecIds, member.chamber);
  const links = [{ label: "Official biography (Congress)", href: `https://bioguide.congress.gov/search/bio/${member.bioguide}` }];
  if (fecId) links.push({ label: "FEC candidate page", href: `https://www.fec.gov/data/candidate/${fecId}/` });
  return { member, trades, fec, links };
}
