// President and Vice President. Every figure below comes from the annual OGE Form 278e filings
// (reporting year 2025, posted by the Office of Government Ethics on June 30, 2026) or from the
// news reports named next to it. The filings report ranges and categories, not exact totals, so
// numbers are shown the way they were printed or reported. Check each against its linked source.

type Fact = { label: string; value: string; note?: string };
type Person = {
  office: string;
  name: string;
  line: string;
  facts: Fact[];
  filing: { label: string; href: string };
  reports?: { label: string; href: string }[];
  caveat: string;
};

const OGE_TRUMP = "https://extapps2.oge.gov/201/Presiden.nsf/PAS+Index/69AEAA9D7455ACD585258E27002DDEE1/$FILE/Donald-J-Trump-2026-278ANNUAL.pdf";
const OGE_VANCE = "https://extapps2.oge.gov/201/Presiden.nsf/PAS+Index/40CE0F66F853096985258E27002DDFBB/$FILE/JD-Vance-2026-278ANNUAL.pdf";

const PEOPLE: Person[] = [
  {
    office: "President",
    name: "Donald J. Trump",
    line: "Republican. 47th President.",
    facts: [
      { label: "Crypto-related income, 2025", value: "About $1.2 to $1.4 billion", note: "AP says about $1.2 billion. Bloomberg and ABC say at least $1.4 billion. The gap is in what each outlet counts." },
      { label: "World Liberty Financial", value: "More than $500 million", note: "From sales of tokens and stablecoins. A separate $65 million came from sales of equity in its holding company." },
      { label: "Meme coin royalties", value: "About $635 million", note: "Listed under his meme coin business, CIC Digital LLC." },
    ],
    filing: { label: "Read the filing (OGE, 927 pages)", href: OGE_TRUMP },
    reports: [
      { label: "AP summary", href: "https://abcnews.com/Politics/wireStory/crypto-real-estate-watches-trump-made-1-billion-134388883" },
      { label: "Bloomberg Law", href: "https://news.bloomberglaw.com/crypto/trumps-1-4-billion-haul-makes-him-biggest-us-crypto-moneymaker" },
    ],
    caveat: "These totals are from news reports on the filing, not tallied by this site.",
  },
  {
    office: "Vice President",
    name: "JD Vance",
    line: "Republican. 50th Vice President.",
    facts: [
      { label: "Brokerage ETFs (Schwab)", value: "$1M to $5M each in QQQ, DIA and SPY", note: "Value bands exactly as printed on the form." },
      { label: "Cash account (Huntington)", value: "$1M to $5M", note: "Held through JD Vance Enterprises LLC." },
      { label: "Bitcoin (Coinbase)", value: "$250,001 to $500,000" },
      { label: "Book royalties (Hillbilly Elegy)", value: "$1M to $5M from HarperCollins", note: "Plus smaller foreign royalties and advances." },
    ],
    filing: { label: "Read the filing (OGE, short)", href: OGE_VANCE },
    caveat: "The form reports value bands, so no exact net worth can be read from it.",
  },
];

export default function Executive() {
  return (
    <div className="exec">
      <p className="small">
        Latest annual reports: <strong>year 2025</strong>, posted by the Office of Government Ethics on <strong>June 30, 2026</strong>.
      </p>
      <div className="board-grid">
        {PEOPLE.map((p) => (
          <div className="card inner exec-card" key={p.name}>
            <p className="eyebrow">{p.office}</p>
            <h4 className="sub-h">{p.name}</h4>
            <p className="meta small">{p.line}</p>
            <dl className="exec-facts">
              {p.facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>
                    <strong>{f.value}</strong>
                    {f.note ? <span className="meta small"> {f.note}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="meta small">{p.caveat}</p>
            <p className="small exec-links">
              <a className="ext" href={p.filing.href} target="_blank" rel="noopener noreferrer">
                {p.filing.label}
              </a>
              {p.reports?.map((r) => (
                <a className="ext" key={r.href} href={r.href} target="_blank" rel="noopener noreferrer">
                  {r.label}
                </a>
              ))}
            </p>
          </div>
        ))}
      </div>
      <div className="exec-note">
        <p className="small">More ways to look:</p>
        <p className="small exec-links">
          <a className="ext" href="https://extapps2.oge.gov/Web/OGE.nsf/accessdocs_disclosure-quickstart" target="_blank" rel="noopener noreferrer">
            How to get reports (OGE)
          </a>
          <a className="ext" href="https://www.whitehouse.gov/financial-disclosures" target="_blank" rel="noopener noreferrer">
            White House disclosures page
          </a>
        </p>
      </div>
    </div>
  );
}
