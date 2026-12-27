// Curated links for the Resources page. Edit this file to add or remove one. Each entry points to the
// original publisher or agency, never to a copy.
export type Resource = { name: string; href: string; note: string };
export type ResourceGroup = { id: string; title: string; blurb: string; items: Resource[] };

export const RESOURCE_GROUPS: ResourceGroup[] = [
  {
    id: "founding",
    title: "Founding documents",
    blurb: "The texts themselves, from the National Archives and the Library of Congress.",
    items: [
      { name: "The Constitution (National Archives)", href: "https://www.archives.gov/founding-docs/constitution", note: "Full text with the amendments." },
      { name: "Constitution Annotated (Congress)", href: "https://constitution.congress.gov", note: "What courts have said about each clause, in plain terms." },
      { name: "Declaration of Independence", href: "https://www.archives.gov/founding-docs/declaration", note: "Transcript and the original image." },
      { name: "Bill of Rights", href: "https://www.archives.gov/founding-docs/bill-of-rights", note: "The first ten amendments, with background." },
      { name: "The Federalist Papers (Library of Congress)", href: "https://guides.loc.gov/federalist-papers/full-text", note: "All 85 essays, full text." },
    ],
  },
  {
    id: "primary",
    title: "Government primary sources",
    blurb: "Go to the document, not someone's description of it.",
    items: [
      { name: "Congress.gov", href: "https://www.congress.gov", note: "Bills, votes, members, and committee records." },
      { name: "Federal Register", href: "https://www.federalregister.gov", note: "Executive orders, proposed rules, and agency notices." },
      { name: "GovInfo", href: "https://www.govinfo.gov", note: "Official publications, the Congressional Record, and court opinions." },
      { name: "Supreme Court of the United States", href: "https://www.supremecourt.gov", note: "Opinions, argument calendars, and dockets." },
      { name: "Congressional Research Service reports", href: "https://crsreports.congress.gov", note: "Nonpartisan explainers written for Congress." },
      { name: "Government Accountability Office (GAO)", href: "https://www.gao.gov", note: "Audits and investigations of federal programs." },
      { name: "Congressional Budget Office (CBO)", href: "https://www.cbo.gov", note: "Cost estimates and budget projections." },
      { name: "USAspending.gov", href: "https://www.usaspending.gov", note: "Where federal money goes, down to contracts and grants." },
      { name: "Regulations.gov", href: "https://www.regulations.gov", note: "Proposed rules and public comments." },
      { name: "SEC EDGAR", href: "https://www.sec.gov/edgar", note: "Company filings: insider trades, annual reports, and more." },
      { name: "Federal Election Commission", href: "https://www.fec.gov", note: "Campaign finance filings." },
      { name: "FOIA.gov", href: "https://www.foia.gov", note: "How to file a Freedom of Information Act request with any agency." },
    ],
  },
  {
    id: "military",
    title: "Military and veterans",
    blurb: "Records, benefits, footage, and help.",
    items: [
      { name: "Military service records and DD Form 214 (National Archives)", href: "https://www.archives.gov/veterans/military-service-records", note: "How a veteran or next of kin requests a DD214 or other records." },
      { name: "U.S. Department of Veterans Affairs", href: "https://www.va.gov", note: "Benefits, health care, and claims." },
      { name: "Department of Defense", href: "https://www.defense.gov", note: "Official releases, transcripts, and contracts." },
      { name: "DVIDS (Defense Visual Information Distribution Service)", href: "https://www.dvidshub.net", note: "Official military photos and video, free to use with credit." },
      { name: "Veterans Crisis Line", href: "https://www.veteranscrisisline.net", note: "Call 988 and press 1, or text 838255. Worth sharing with your audience." },
    ],
  },
  {
    id: "verify",
    title: "Verification and fact-checking",
    blurb: "Check a claim, a photo, or an old web page before you run with it.",
    items: [
      { name: "Google Fact Check Explorer", href: "https://toolbox.google.com/factcheck/explorer", note: "Search fact-checks from many outlets at once." },
      { name: "PolitiFact", href: "https://www.politifact.com", note: "Rates political claims." },
      { name: "FactCheck.org", href: "https://www.factcheck.org", note: "Nonpartisan project of the Annenberg Public Policy Center." },
      { name: "Snopes", href: "https://www.snopes.com", note: "Viral claims and rumors." },
      { name: "TinEye reverse image search", href: "https://tineye.com", note: "Find where a photo first appeared." },
      { name: "Wayback Machine", href: "https://web.archive.org", note: "See a page as it looked before it was changed or deleted." },
    ],
  },
  {
    id: "ethics",
    title: "Ethics and legal help",
    blurb: "Protect your work and your sources.",
    items: [
      { name: "SPJ Code of Ethics", href: "https://www.spj.org/ethicscode.asp", note: "The standard code: seek truth, minimize harm, act independently, be accountable." },
      { name: "Reporters Committee for Freedom of the Press", href: "https://www.rcfp.org", note: "Free legal guides and a hotline for journalists." },
      { name: "Freedom of the Press Foundation", href: "https://freedom.press", note: "Digital security guides for protecting sources." },
    ],
  },
];
