"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePins, type Pin } from "@/components/PinsProvider";
import { addDays, etDay, longDate, shortDate } from "@/lib/format";

type Tab = "board" | "brief" | "ideas" | "corrections";
type Status = "idea" | "scripting" | "filmed" | "posted";
type Idea = { id: string; title: string; notes: string | null; status: Status; platform: string | null; publish_on: string | null; created_at: string };
type Correction = { id: string; happened_on: string; platform: string | null; what_was_wrong: string; correction: string; link: string | null; created_at: string };

const STATUS_LABEL: Record<Status, string> = { idea: "Idea", scripting: "Scripting", filmed: "Filmed", posted: "Posted" };
const STATUSES: Status[] = ["idea", "scripting", "filmed", "posted"];
const PLATFORMS = ["TikTok", "YouTube", "Instagram", "Substack", "Other"];

async function send(method: string, url: string, body?: unknown): Promise<Response> {
  return fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
}

function dayOf(iso: string | null): string {
  return iso ? etDay(new Date(iso).getTime()) : "";
}

export default function Studio() {
  const [tab, setTab] = useState<Tab>("board");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const togglePick = (link: string) =>
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(link)) next.delete(link);
      else next.add(link);
      return next;
    });

  const tabs: [Tab, string][] = [
    ["board", "Story board"],
    ["brief", `Brief builder${picked.size ? ` (${picked.size})` : ""}`],
    ["ideas", "Ideas and calendar"],
    ["corrections", "Corrections log"],
  ];

  return (
    <div className="stack">
      <div className="subtabs" role="tablist" aria-label="Studio">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`subtab${tab === id ? " active" : ""}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === "board" ? <StoryBoard picked={picked} onPick={togglePick} goBrief={() => setTab("brief")} /> : null}
      {tab === "brief" ? <Brief picked={picked} onPick={togglePick} /> : null}
      {tab === "ideas" ? <Ideas /> : null}
      {tab === "corrections" ? <Corrections /> : null}
    </div>
  );
}

/* ---------- Story board ---------- */

function StoryBoard({ picked, onPick, goBrief }: { picked: Set<string>; onPick: (l: string) => void; goBrief: () => void }) {
  const { pins, ready, error, toggle } = usePins();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<string | null>(null);

  const saveNote = async (pin: Pin) => {
    const text = notes[pin.link];
    if (text === undefined || text === (pin.note ?? "")) return;
    const res = await send("PATCH", "/api/pins", { link: pin.link, note: text });
    setSaved(res.ok ? pin.link : null);
  };

  if (!ready) return <p className="meta">Loading your pins...</p>;
  return (
    <section className="card">
      <div className="toolbar">
        <div>
          <h2 className="sub-h">Story board</h2>
          <p className="meta small">Everything you pin anywhere on the site lands here and stays until you unpin it. Tick stories to build a brief.</p>
        </div>
        <button className="btn btn-primary" disabled={!picked.size} onClick={goBrief}>
          Build a brief ({picked.size})
        </button>
      </div>
      {error ? <p className="meta small">{error}</p> : null}
      {pins.length === 0 ? (
        <p className="meta">Nothing pinned yet. Use the pin button on any headline on the Dashboard or Military pages.</p>
      ) : (
        <ul className="studio-list">
          {pins.map((p) => (
            <li key={p.link} className="studio-item">
              <label className="studio-pick">
                <input type="checkbox" checked={picked.has(p.link)} onChange={() => onPick(p.link)} />
                <span className="sr-only">Include in brief</span>
              </label>
              <div className="studio-body">
                <a className="ext" href={p.link} target="_blank" rel="noopener noreferrer">
                  {p.title}
                </a>
                <p className="meta small">
                  {p.source_name ?? "Unknown source"}
                  {p.published_at ? ` · ${shortDate(dayOf(p.published_at))}` : ""} · pinned {shortDate(dayOf(p.pinned_at))}
                </p>
                <label className="field">
                  Your note
                  <textarea
                    className="input"
                    rows={2}
                    maxLength={2000}
                    placeholder="Angle, what to check, who to quote..."
                    value={notes[p.link] ?? p.note ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [p.link]: e.target.value }))}
                    onBlur={() => void saveNote(p)}
                  />
                </label>
                {saved === p.link ? <p className="meta small">Note saved.</p> : null}
              </div>
              <button className="btn danger" onClick={() => void toggle({ link: p.link, title: p.title })}>
                Unpin
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- Brief builder ---------- */

function Brief({ picked, onPick }: { picked: Set<string>; onPick: (l: string) => void }) {
  const { pins } = usePins();
  const [topic, setTopic] = useState("");
  const [copied, setCopied] = useState(false);
  const chosen = useMemo(() => pins.filter((p) => picked.has(p.link)), [pins, picked]);

  // Plain text on purpose: it gets pasted into scripts, notes and messages. No special dashes.
  const text = useMemo(() => {
    const lines: string[] = [];
    lines.push(`BRIEF${topic.trim() ? `: ${topic.trim()}` : ""}`);
    lines.push(`Prepared ${longDate(etDay())}`);
    lines.push("");
    chosen.forEach((p, i) => {
      lines.push(`${i + 1}. ${p.title}`);
      lines.push(`   Source: ${p.source_name ?? "Unknown"}${p.published_at ? `, ${longDate(dayOf(p.published_at))}` : ""}`);
      if (p.summary) lines.push(`   What it says: ${p.summary}`);
      if (p.note) lines.push(`   My note: ${p.note}`);
      lines.push(`   Link: ${p.link}`);
      lines.push("");
    });
    if (chosen.length) {
      lines.push("Check each claim against the linked source before you publish.");
    }
    return lines.join("\n");
  }, [chosen, topic]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="card">
      <h2 className="sub-h">Brief builder</h2>
      <p className="meta small">Pick stories on the Story board, then copy a clean fact block with sources.</p>
      {chosen.length === 0 ? (
        <p className="meta">No stories picked yet. Go to the Story board and tick the ones you want.</p>
      ) : (
        <>
          <label className="field">
            Topic or working title (optional)
            <input className="input" value={topic} maxLength={120} onChange={(e) => setTopic(e.target.value)} />
          </label>
          <ul className="plain-list">
            {chosen.map((p) => (
              <li key={p.link}>
                {p.title} <button className="btn" onClick={() => onPick(p.link)}>Remove</button>
              </li>
            ))}
          </ul>
          <pre className="brief-box">{text}</pre>
          <button className="btn btn-primary" onClick={() => void copy()}>
            {copied ? "Copied" : "Copy brief"}
          </button>
        </>
      )}
    </section>
  );
}

/* ---------- Ideas and calendar ---------- */

function Ideas() {
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("TikTok");
  const [publishOn, setPublishOn] = useState("");
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/studio/ideas", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setIdeas(((await res.json()) as { ideas: Idea[] }).ideas);
      setErr(null);
    } catch {
      setErr("Ideas are unavailable right now.");
      setIdeas([]);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await send("POST", "/api/studio/ideas", { title, platform, publishOn: publishOn || null, notes });
    if (!res.ok) return setErr("Couldn't save that idea. Try again.");
    setTitle("");
    setNotes("");
    setPublishOn("");
    await load();
  };
  const patch = async (id: string, change: Record<string, unknown>) => {
    const res = await send("PATCH", "/api/studio/ideas", { id, ...change });
    if (!res.ok) setErr("Couldn't save that change.");
    await load();
  };
  const remove = async (id: string) => {
    if (!window.confirm("Delete this idea?")) return;
    await send("DELETE", `/api/studio/ideas?id=${id}`);
    await load();
  };

  const today = etDay();
  const scheduled = (ideas ?? [])
    .filter((i) => i.publish_on && i.status !== "posted")
    .sort((a, b) => (a.publish_on! < b.publish_on! ? -1 : 1));
  const byStatus = (s: Status) => (ideas ?? []).filter((i) => i.status === s);

  return (
    <div className="stack">
      <section className="card">
        <h2 className="sub-h">Add an idea</h2>
        <form className="stack" onSubmit={(e) => void add(e)}>
          <label className="field">
            Idea
            <input className="input" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <div className="toolbar-right wrap">
            <label className="field">
              Platform
              <select className="input" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                {PLATFORMS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Planned post date (optional)
              <input className="input" type="date" value={publishOn} onChange={(e) => setPublishOn(e.target.value)} />
            </label>
          </div>
          <label className="field">
            Notes (optional)
            <textarea className="input" rows={2} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <button className="btn btn-primary" type="submit">
            Save idea
          </button>
        </form>
        {err ? <p className="meta small">{err}</p> : null}
      </section>

      <section className="card">
        <h2 className="sub-h">Content calendar</h2>
        <p className="meta small">Ideas with a post date, soonest first. Times are Eastern.</p>
        {scheduled.length === 0 ? (
          <p className="meta">Nothing scheduled. Give an idea a post date and it shows up here.</p>
        ) : (
          <ul className="studio-list">
            {scheduled.map((i) => {
              const late = i.publish_on! < today;
              return (
                <li key={i.id} className="studio-item">
                  <div className="studio-body">
                    <strong>{i.title}</strong>
                    <p className="meta small">
                      {late ? "Overdue: " : i.publish_on === today ? "Today: " : i.publish_on === addDays(today, 1) ? "Tomorrow: " : ""}
                      {longDate(i.publish_on!)} · {i.platform ?? "No platform"} · {STATUS_LABEL[i.status]}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="board-grid studio-cols">
        {STATUSES.map((s) => (
          <section key={s} className="card inner">
            <p className="eyebrow">{STATUS_LABEL[s]} ({byStatus(s).length})</p>
            {ideas === null ? <p className="meta small">Loading...</p> : null}
            <ul className="studio-list">
              {byStatus(s).map((i) => (
                <li key={i.id} className="studio-card">
                  <strong>{i.title}</strong>
                  <p className="meta small">
                    {i.platform ?? "No platform"}
                    {i.publish_on ? ` · ${shortDate(i.publish_on)}` : ""}
                  </p>
                  {i.notes ? <p className="small">{i.notes}</p> : null}
                  <div className="toolbar-right wrap">
                    <label className="sr-only" htmlFor={`st-${i.id}`}>Move to</label>
                    <select id={`st-${i.id}`} className="input studio-select" value={i.status} onChange={(e) => void patch(i.id, { status: e.target.value })}>
                      {STATUSES.map((x) => (
                        <option key={x} value={x}>
                          {STATUS_LABEL[x]}
                        </option>
                      ))}
                    </select>
                    <label className="sr-only" htmlFor={`dt-${i.id}`}>Post date</label>
                    <input id={`dt-${i.id}`} className="input studio-select" type="date" value={i.publish_on ?? ""} onChange={(e) => void patch(i.id, { publishOn: e.target.value })} />
                    <button className="btn danger" onClick={() => void remove(i.id)}>
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ---------- Corrections log ---------- */

function Corrections() {
  const [rows, setRows] = useState<Correction[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [day, setDay] = useState(etDay());
  const [platform, setPlatform] = useState("TikTok");
  const [wrong, setWrong] = useState("");
  const [fix, setFix] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/studio/corrections", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setRows(((await res.json()) as { corrections: Correction[] }).corrections);
      setErr(null);
    } catch {
      setErr("The corrections log is unavailable right now.");
      setRows([]);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await send("POST", "/api/studio/corrections", { happenedOn: day, platform, whatWasWrong: wrong, correction: fix, link: link || null });
    if (!res.ok) return setErr("Couldn't save that. If you added a link, it must start with http or https.");
    setWrong("");
    setFix("");
    setLink("");
    await load();
  };
  const remove = async (id: string) => {
    if (!window.confirm("Delete this entry? A correction record is worth keeping.")) return;
    await send("DELETE", `/api/studio/corrections?id=${id}`);
    await load();
  };
  const copyNote = async (c: Correction) => {
    const note = `CORRECTION (${longDate(c.happened_on)}): ${c.what_was_wrong} The accurate information: ${c.correction}`;
    try {
      await navigator.clipboard.writeText(note);
      setCopied(c.id);
      setTimeout(() => setCopied(null), 2500);
    } catch {
      setCopied(null);
    }
  };

  return (
    <div className="stack">
      <section className="card">
        <h2 className="sub-h">Log a correction</h2>
        <p className="meta small">A running record of anything you got wrong and how you fixed it. It builds trust and protects you.</p>
        <form className="stack" onSubmit={(e) => void add(e)}>
          <div className="toolbar-right wrap">
            <label className="field">
              Date
              <input className="input" type="date" value={day} onChange={(e) => setDay(e.target.value)} required />
            </label>
            <label className="field">
              Platform
              <select className="input" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                {PLATFORMS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="field">
            What was wrong
            <textarea className="input" rows={2} maxLength={2000} value={wrong} onChange={(e) => setWrong(e.target.value)} required />
          </label>
          <label className="field">
            The correction
            <textarea className="input" rows={2} maxLength={2000} value={fix} onChange={(e) => setFix(e.target.value)} required />
          </label>
          <label className="field">
            Link to the post or source (optional)
            <input className="input" type="url" value={link} maxLength={2000} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
          </label>
          <button className="btn btn-primary" type="submit">
            Save to log
          </button>
        </form>
        {err ? <p className="meta small">{err}</p> : null}
      </section>
      <section className="card">
        <h2 className="sub-h">Log</h2>
        {rows === null ? <p className="meta">Loading...</p> : rows.length === 0 ? <p className="meta">No corrections logged.</p> : null}
        <ul className="studio-list">
          {(rows ?? []).map((c) => (
            <li key={c.id} className="studio-card">
              <p className="meta small">
                {longDate(c.happened_on)} · {c.platform ?? "No platform"}
              </p>
              <p>
                <strong>Wrong:</strong> {c.what_was_wrong}
              </p>
              <p>
                <strong>Correct:</strong> {c.correction}
              </p>
              <div className="toolbar-right wrap">
                {c.link ? (
                  <a className="ext" href={c.link} target="_blank" rel="noopener noreferrer">
                    Original post or source
                  </a>
                ) : null}
                <button className="btn" onClick={() => void copyNote(c)}>
                  {copied === c.id ? "Copied" : "Copy correction note"}
                </button>
                <button className="btn danger" onClick={() => void remove(c.id)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
