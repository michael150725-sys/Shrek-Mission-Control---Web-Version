"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Archive, Plus, RotateCcw } from "lucide-react";
import Sparkline from "./Sparkline";

export type SituationCard = {
  id: string;
  name: string;
  keywords: string[];
  status: "active" | "archived";
  articleCount: number;
  outletCount: number;
  top: { headline: string; outletCount: number } | null;
  spark: { day: string; count: number }[];
};

export default function SituationsBoard() {
  const [cards, setCards] = useState<SituationCard[] | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [keywords, setKeywords] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/situations?archived=1", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const json = (await res.json()) as { situations: SituationCard[] };
      setCards(json.situations);
      setError(null);
    } catch {
      setError("Couldn't load situations right now.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !name.trim() || !keywords.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/situations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, keywords }),
      });
      if (!res.ok) throw new Error();
      setName("");
      setKeywords("");
      setAdding(false);
      await load();
    } catch {
      setError("Couldn't add that situation. Check the name and keywords.");
    } finally {
      setBusy(false);
    }
  };

  const revive = async (id: string) => {
    const res = await fetch(`/api/situations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active" }),
    });
    if (res.ok) await load();
    else setError("Couldn't revive that situation.");
  };

  const active = (cards ?? []).filter((c) => c.status === "active");
  const archived = (cards ?? []).filter((c) => c.status === "archived");
  const shown = showArchived ? [...active, ...archived] : active;

  return (
    <section className="card accent-card accent-blue">
      <div className="toolbar">
        <div>
          <h2>Situations</h2>
          <p className="meta">
            Each card follows one story by keyword. Open a card for its notes, coverage history, and timeline. Counts are
            articles in the last 24 hours.
          </p>
        </div>
        <div className="toolbar-right">
          {archived.length ? (
            <label className="check">
              <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
              Show archived ({archived.length})
            </label>
          ) : null}
          <button className="btn" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
            <Plus size={16} /> Add situation
          </button>
        </div>
      </div>

      {adding ? (
        <form className="inline-form" onSubmit={add}>
          <label className="field">
            <span>Name</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Venezuela" />
          </label>
          <label className="field">
            <span>Keywords (separate with commas)</span>
            <input className="input" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="venezuela, caracas, maduro" />
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy || !name.trim() || !keywords.trim()}>
            {busy ? "Adding..." : "Add"}
          </button>
        </form>
      ) : null}

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {!cards && !error ? <p className="meta">Loading situations...</p> : null}

      <div className="sit-grid">
        {shown.map((c) => (
          <article key={c.id} className={c.status === "archived" ? "sit-card archived" : "sit-card"}>
            <Link href={`/military/${c.id}`} className="sit-link" aria-label={`Open ${c.name}`}>
              <div className="sit-head">
                <h3>{c.name}</h3>
                {c.status === "archived" ? (
                  <span className="pill">
                    <Archive size={12} aria-hidden /> Archived
                  </span>
                ) : null}
              </div>
              <p className="sit-count">
                <strong>{c.articleCount}</strong> articles <span className="small">from {c.outletCount} outlets</span>
              </p>
              <Sparkline values={c.spark.map((s) => s.count)} />
              <p className="sit-top">{c.top ? c.top.headline : "Nothing matching in the last 24 hours."}</p>
            </Link>
            {c.status === "archived" ? (
              <button className="btn" onClick={() => void revive(c.id)}>
                <RotateCcw size={14} /> Revive
              </button>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
