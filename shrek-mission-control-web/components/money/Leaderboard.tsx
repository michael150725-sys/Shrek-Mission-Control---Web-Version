"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { shortDate } from "@/lib/format";

type Trader = {
  bioguide: string;
  name: string;
  partyCode: "D" | "R" | "I";
  state: string;
  district: number | null;
  chamber: "house" | "senate";
  trades: number;
  buys: number;
  sells: number;
  lastTrade: string | null;
};
type Board = { democrats: Trader[]; republicans: Trader[]; others: Trader[]; unmatched: number; stale: boolean };
type Person = { id: string; name: string; party: string; state: string; district: number | null; chamber: string };

const place = (t: { state: string; district: number | null; chamber: string }) =>
  t.chamber === "senate" ? `${t.state} (Senate)` : `${t.state}${t.district ? `-${t.district}` : " at-large"}`;

function Column({ title, rows }: { title: string; rows: Trader[] }) {
  return (
    <div className="board-col">
      <h4 className="sub-h">{title}</h4>
      {rows.length === 0 ? (
        <p className="meta small">No traders in this group in the last 3 months.</p>
      ) : (
        <ol className="board-list">
          {rows.map((t, i) => (
            <li key={t.bioguide}>
              <span className="rank">{i + 1}</span>
              <div>
                <Link href={`/money/member/${t.bioguide}`} className="board-name">
                  {t.name}
                </Link>
                <div className="meta small">
                  {place(t)} &middot; {t.trades} trades ({t.buys} buys, {t.sells} sales)
                  {t.lastTrade ? ` · last ${shortDate(t.lastTrade)}` : ""}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function Leaderboard() {
  const [chamber, setChamber] = useState<"house" | "senate" | "all">("house");
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState(false);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    let off = false;
    setBoard(null);
    setError(false);
    fetch(`/api/money/leaderboard?chamber=${chamber}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => !off && setBoard(j))
      .catch(() => !off && setError(true));
    return () => {
      off = true;
    };
  }, [chamber]);

  const loadPeople = () => {
    if (people) return;
    fetch("/api/money/legislators")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setPeople(j.members))
      .catch(() => setPeople([]));
  };

  const hits = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!people || term.length < 2) return [];
    return people.filter((p) => p.name.toLowerCase().includes(term)).slice(0, 8);
  }, [people, q]);

  return (
    <div>
      <div className="toolbar">
        <div className="subtabs" role="tablist" aria-label="Chamber">
          {(["house", "senate", "all"] as const).map((c) => (
            <button key={c} role="tab" aria-selected={chamber === c} className={`subtab${chamber === c ? " active" : ""}`} onClick={() => setChamber(c)}>
              {c === "house" ? "House" : c === "senate" ? "Senate" : "Both"}
            </button>
          ))}
        </div>
        <div className="member-search">
          <label className="sr-only" htmlFor="member-q">
            Find a member of Congress
          </label>
          <input
            id="member-q"
            className="input"
            placeholder="Find any member..."
            value={q}
            onFocus={loadPeople}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
          />
          {hits.length > 0 ? (
            <ul className="search-pop">
              {hits.map((p) => (
                <li key={p.id}>
                  <Link href={`/money/member/${p.id}`}>
                    {p.name} <span className="meta small">({p.party}, {place(p)})</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      {error ? (
        <p className="meta">The trade data could not load right now. Try again in a little while.</p>
      ) : !board ? (
        <p className="meta">Loading...</p>
      ) : (
        <>
          <div className="board-grid">
            <Column title="Democrats" rows={board.democrats} />
            <Column title="Republicans" rows={board.republicans} />
          </div>
          {board.others.length ? <Column title="Independents" rows={board.others} /> : null}
          <p className="meta small">
            Top 5 per party by number of disclosed stock trades over roughly the last 3 months, chosen by the numbers alone. Disclosures arrive up to 45 days after a trade, so this is not live.
            {board.unmatched ? ` ${board.unmatched} listed traders could not be matched to a sitting member and are left out.` : ""}
            {board.stale ? " Showing the last saved copy because the source did not respond." : ""}
          </p>
        </>
      )}
    </div>
  );
}
