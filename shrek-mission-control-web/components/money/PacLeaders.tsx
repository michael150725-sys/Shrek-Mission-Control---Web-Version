"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { money } from "@/lib/format";

type Leader = {
  bioguide: string;
  name: string;
  partyCode: "D" | "R" | "I";
  state: string;
  district: number | null;
  pac: number;
  receipts: number;
  share: number;
};
type Payload = { data: { cycle: number; house: Leader[]; senate: Leader[]; usingDemoKey: boolean }; stale: boolean };

const place = (l: Leader) => (l.district !== null && l.district > 0 ? `${l.state}-${l.district}` : l.state);

function Table({ rows, label }: { rows: Leader[]; label: string }) {
  if (!rows.length) return <p className="meta">No {label} data came back.</p>;
  const max = Math.max(...rows.map((r) => r.pac));
  return (
    <div className="table-scroll">
      <table className="data-table">
        <caption className="sr-only">{label}: top 5 by PAC and committee money</caption>
        <thead>
          <tr>
            <th>#</th>
            <th>Member</th>
            <th>From PACs and committees</th>
            <th>Share of all money raised</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.bioguide}>
              <td>{i + 1}</td>
              <td>
                <Link className="board-name" href={`/money/member/${r.bioguide}`}>
                  {r.name}
                </Link>{" "}
                <span className="meta small">
                  ({r.partyCode}, {place(r)})
                </span>
              </td>
              <td>
                <strong>{money(r.pac)}</strong>
                <div className="pac-bar" aria-hidden="true">
                  <span style={{ width: `${Math.max(4, (r.pac / max) * 100)}%` }} />
                </div>
              </td>
              <td>{Math.round(r.share * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PacLeaders() {
  const [state, setState] = useState<{ status: "loading" } | { status: "error" } | { status: "ok"; p: Payload }>({ status: "loading" });
  const [chamber, setChamber] = useState<"house" | "senate">("house");

  useEffect(() => {
    let live = true;
    fetch("/api/money/pac")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad"))))
      .then((p: Payload) => live && setState({ status: "ok", p }))
      .catch(() => live && setState({ status: "error" }));
    return () => {
      live = false;
    };
  }, []);

  if (state.status === "loading") return <p className="meta">Loading PAC money...</p>;
  if (state.status === "error") return <p className="meta">The PAC money data could not load right now. It will retry the next time you open this page.</p>;
  const { cycle, house, senate, usingDemoKey } = state.p.data;
  const rows = chamber === "house" ? house : senate;
  return (
    <>
      <p className="meta small">
        Money from other political committees (PACs and party or leadership committees) to each member&apos;s own campaign, {cycle - 1} to {cycle} election cycle. Open a name to see which PACs gave.
      </p>
      <div className="subtabs" role="tablist" aria-label="Chamber">
        {(["house", "senate"] as const).map((c) => (
          <button key={c} role="tab" aria-selected={chamber === c} className={`subtab${chamber === c ? " active" : ""}`} onClick={() => setChamber(c)}>
            {c === "house" ? "House" : "Senate"}
          </button>
        ))}
      </div>
      <Table rows={rows} label={chamber === "house" ? "House" : "Senate"} />
      <p className="meta small">
        Ranked among sitting members who are among the biggest fundraisers this cycle (top 300 House, top 200 Senate by total raised), because the FEC cannot sort by PAC money directly. A member outside that group would not appear. Reports are filed on a schedule, so the newest weeks may be missing. Source: Federal Election Commission.
        {usingDemoKey ? " Using a shared, rate-limited key until a free FEC key is added." : ""}
        {state.p.stale ? " Showing the last saved copy because the source did not respond." : ""}
      </p>
    </>
  );
}
