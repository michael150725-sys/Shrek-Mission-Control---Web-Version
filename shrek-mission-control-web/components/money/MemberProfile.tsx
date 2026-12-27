"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { daysBetween, longDate, money, shortDate } from "@/lib/format";

type Trade = {
  ticker: string | null;
  asset: string | null;
  type: string | null;
  amount_range: string | null;
  transaction_date: string | null;
  disclosure_date: string | null;
  filing_portal: string | null;
};
type Profile = {
  member: { bioguide: string; name: string; partyCode: "D" | "R" | "I"; party: string; state: string; district: number | null; chamber: "house" | "senate" };
  trades:
    | { status: "ok"; stale: boolean; detail: { stats: { trades: number; buys: number; sells: number; last_trade: string | null }; trades: Trade[] } }
    | { status: "none" }
    | { status: "error" };
  fec:
    | {
        status: "ok";
        stale: boolean;
        summary: {
          committeeName: string | null;
          cycles: { year: number; receipts: number | null; disbursements: number | null; cashOnHand: number | null; individual: number | null; committees: number | null; coverageEnd: string | null; report: string | null }[];
          employers: { employer: string; total: number; count: number }[];
          employerYear: number | null;
          pacs?: { name: string; kind: string; parent: string | null; total: number; gifts: number }[];
          pacYear?: number | null;
          usingDemoKey: boolean;
        };
      }
    | { status: "none" }
    | { status: "error" };
  links: { label: string; href: string }[];
};

const typeLabel = (t: string | null) => (t === "purchase" ? "Buy" : t?.startsWith("sale") ? "Sale" : t ? t[0].toUpperCase() + t.slice(1) : "n/a");

export default function MemberProfile({ id }: { id: string }) {
  const [data, setData] = useState<Profile | null>(null);
  const [state, setState] = useState<"loading" | "error" | "missing">("loading");
  const [all, setAll] = useState(false);

  useEffect(() => {
    let off = false;
    fetch(`/api/money/member/${id}`)
      .then(async (r) => {
        if (r.status === 404) return !off && setState("missing");
        if (!r.ok) throw new Error();
        const j = (await r.json()) as Profile;
        if (!off) setData(j);
      })
      .catch(() => !off && setState("error"));
    return () => {
      off = true;
    };
  }, [id]);

  const back = (
    <Link href="/money" className="back-link">
      &larr; Back to Follow the Money
    </Link>
  );

  if (state === "missing") return <div className="stack">{back}<p className="meta">No sitting member with that ID.</p></div>;
  if (state === "error") return <div className="stack">{back}<p className="meta">This profile could not load right now. Try again in a little while.</p></div>;
  if (!data) return <div className="stack">{back}<p className="meta">Loading...</p></div>;

  const m = data.member;
  const where = m.chamber === "senate" ? `${m.state}, Senate` : `${m.state}${m.district ? `-${m.district}` : " at-large"}, House`;
  const trades = data.trades.status === "ok" ? data.trades.detail.trades : [];
  const shown = all ? trades : trades.slice(0, 25);

  return (
    <div className="stack">
      {back}
      <section className="card accent-card">
        <p className="eyebrow">{m.chamber === "senate" ? "Senator" : "Representative"}</p>
        <h2>{m.name}</h2>
        <p className="meta">
          {m.party} &middot; {where}
        </p>
        <p className="small">
          {data.links.map((l, i) => (
            <span key={l.href}>
              {i ? " · " : ""}
              <a className="ext" href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label}
              </a>
            </span>
          ))}
        </p>
      </section>

      <section className="card">
        <h3 className="sub-h">Stock trades, last 3 months</h3>
        {data.trades.status === "error" ? (
          <p className="meta">The trade data could not load right now.</p>
        ) : data.trades.status === "none" ? (
          <p className="meta">No disclosed stock trades found in the last 3 months. That can also mean this member is not in the trade feed.</p>
        ) : (
          <>
            <p>
              <strong>{data.trades.detail.stats.trades}</strong> trades: {data.trades.detail.stats.buys} buys, {data.trades.detail.stats.sells} sales
              {data.trades.detail.stats.last_trade ? `. Most recent ${longDate(data.trades.detail.stats.last_trade)}.` : "."}
            </p>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Traded</th>
                    <th>Asset</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Filed</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((t, i) => {
                    const lag = t.transaction_date && t.disclosure_date ? daysBetween(t.transaction_date, t.disclosure_date) : null;
                    return (
                      <tr key={i}>
                        <td>{t.transaction_date ? shortDate(t.transaction_date) : "n/a"}</td>
                        <td>
                          <strong>{t.ticker ?? ""}</strong> <span className="meta small">{t.asset}</span>
                        </td>
                        <td>{typeLabel(t.type)}</td>
                        <td>{t.amount_range ?? "n/a"}</td>
                        <td>
                          {t.disclosure_date ? shortDate(t.disclosure_date) : "n/a"}
                          {lag !== null ? <span className="meta small"> ({lag} days later)</span> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {trades.length > shown.length ? (
              <button className="btn" onClick={() => setAll(true)}>
                Show all {trades.length}
              </button>
            ) : null}
            <p className="meta small">
              Amounts are the ranges members report, not exact values. Some filings list the same trade more than once, so counts can run high.
              {data.trades.stale ? " Showing the last saved copy because the source did not respond." : ""}
            </p>
            <p className="meta small">
              Trade data via{" "}
              <a className="ext" href="https://www.bargo.ai" target="_blank" rel="noopener noreferrer">
                Bargo
              </a>
              , from official House Clerk and Senate disclosure filings.
            </p>
          </>
        )}
      </section>

      <section className="card">
        <h3 className="sub-h">Campaign money (FEC)</h3>
        {data.fec.status === "error" ? (
          <p className="meta">The campaign finance data could not load right now.</p>
        ) : data.fec.status === "none" ? (
          <p className="meta">No FEC candidate ID on file for this member.</p>
        ) : (
          <>
            {data.fec.summary.committeeName ? <p className="meta small">Principal campaign committee: {data.fec.summary.committeeName}</p> : null}
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Election cycle</th>
                    <th>Raised</th>
                    <th>Spent</th>
                    <th>Cash on hand</th>
                    <th>From individuals</th>
                    <th>From committees</th>
                  </tr>
                </thead>
                <tbody>
                  {data.fec.summary.cycles.map((c) => (
                    <tr key={c.year}>
                      <td>
                        {c.year}
                        {c.coverageEnd ? <span className="meta small"> (through {shortDate(c.coverageEnd)})</span> : null}
                      </td>
                      <td>{money(c.receipts)}</td>
                      <td>{money(c.disbursements)}</td>
                      <td>{money(c.cashOnHand)}</td>
                      <td>{money(c.individual)}</td>
                      <td>{money(c.committees)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.fec.summary.employers.length ? (
              <>
                <h4 className="sub-h">Top donor employers, {data.fec.summary.employerYear}</h4>
                <ul className="plain-list">
                  {data.fec.summary.employers.map((e) => (
                    <li key={e.employer}>
                      {e.employer}: {money(e.total)} <span className="meta small">({e.count} contributions)</span>
                    </li>
                  ))}
                </ul>
                <p className="meta small">Itemized contributions only (over $200), grouped by the employer donors reported. Blank, retired, and self-employed entries are left out.</p>
              </>
            ) : null}
            {data.fec.summary.pacs?.length ? (
              <>
                <h4 className="sub-h">Top PAC donors, {data.fec.summary.pacYear}</h4>
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>PAC</th>
                        <th>Type</th>
                        <th>Given</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.fec.summary.pacs.map((p) => (
                        <tr key={p.name}>
                          <td>
                            {p.name}
                            {p.parent ? <span className="meta small"> (connected to {p.parent})</span> : null}
                          </td>
                          <td>{p.kind}</td>
                          <td>
                            {money(p.total)} <span className="meta small">({p.gifts} gifts)</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="meta small">
                  Direct PAC gifts to this member&apos;s campaign, itemized filings only, so small gifts can be missing. A &quot;Corporate&quot; PAC is funded by that company&apos;s employees and executives, not its treasury. Top 8 shown. Gifts from the member&apos;s own joint fundraising committees are left out.
                </p>
              </>
            ) : null}
            <p className="meta small">
              Source: Federal Election Commission.
              {data.fec.summary.usingDemoKey ? " Using a shared, rate-limited key until a free FEC key is added." : ""}
              {data.fec.stale ? " Showing the last saved copy because the source did not respond." : ""}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
