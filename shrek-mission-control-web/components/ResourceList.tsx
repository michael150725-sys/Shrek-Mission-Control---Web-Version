"use client";

import { useMemo, useState } from "react";
import { RESOURCE_GROUPS } from "@/lib/resources";

export default function ResourceList() {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return RESOURCE_GROUPS;
    return RESOURCE_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((i) => `${i.name} ${i.note} ${g.title}`.toLowerCase().includes(term)),
    })).filter((g) => g.items.length);
  }, [q]);

  return (
    <div className="stack">
      <label className="field">
        Search resources
        <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try: FOIA, DD214, fact-check" />
      </label>
      {groups.length === 0 ? <p className="meta">Nothing matches that search.</p> : null}
      {groups.map((g) => (
        <section key={g.id} className="card">
          <h3 className="sub-h">{g.title}</h3>
          <p className="meta small">{g.blurb}</p>
          <ul className="resource-list">
            {g.items.map((i) => (
              <li key={i.href}>
                <a className="ext" href={i.href} target="_blank" rel="noopener noreferrer">
                  {i.name}
                </a>
                <span className="meta small">{i.note}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
