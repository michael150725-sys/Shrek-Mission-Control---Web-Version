"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Archive, ArrowLeft, Download, EyeOff, Pencil, RotateCcw, Star, Trash2 } from "lucide-react";
import type { Story } from "@/lib/cluster";
import { shortDate, stamp } from "@/lib/format";
import StoryBlock from "../StoryBlock";
import HeatStrip from "./HeatStrip";
import TrendChart, { type Snap } from "./TrendChart";

type Sit = {
  id: string;
  name: string;
  keywords: string[];
  exclude_keywords: string[];
  status: "active" | "archived";
  assessment: string;
};
type Note = { id: string; body: string; created_at: string };
type Detail = {
  situation: Sit;
  stories: Story[];
  articleCount: number;
  outletCount: number;
  hiddenCount: number;
  notes: Note[];
  snapshots: Snap[];
};

const jsonHeaders = { "Content-Type": "application/json" };

export default function SituationDetail({ id }: { id: string }) {
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [kw, setKw] = useState("");
  const [exKw, setExKw] = useState("");
  const [assessment, setAssessment] = useState("");
  const [assessState, setAssessState] = useState<"saved" | "dirty" | "saving" | "error">("saved");
  const [noteText, setNoteText] = useState("");
  const [starredOnly, setStarredOnly] = useState(false);
  const [timelineMax, setTimelineMax] = useState(14);
  const loadedOnce = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/situations/${id}`, { cache: "no-store" });
      if (res.status === 404 || res.status === 400) {
        setNotFound(true);
        return;
      }
      if (!res.ok) throw new Error();
      const json = (await res.json()) as Detail;
      setD(json);
      setError(null);
      if (!loadedOnce.current) {
        loadedOnce.current = true;
        setName(json.situation.name);
        setKw(json.situation.keywords.join(", "));
        setExKw(json.situation.exclude_keywords.join(", "));
        setAssessment(json.situation.assessment);
      }
    } catch {
      setError("Couldn't load this situation right now.");
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const patch = async (body: Record<string, unknown>) => {
    const res = await fetch(`/api/situations/${id}`, { method: "PATCH", headers: jsonHeaders, body: JSON.stringify(body) });
    if (!res.ok) throw new Error();
  };

  const saveEdit = async () => {
    try {
      await patch({ name, keywords: kw, excludeKeywords: exKw });
      setEditing(false);
      loadedOnce.current = false;
      await load();
    } catch {
      setError("Couldn't save. The name and at least one keyword are required.");
    }
  };

  const setStatus = async (status: "active" | "archived") => {
    try {
      await patch({ status });
      await load();
    } catch {
      setError("Couldn't change the status. Try again.");
    }
  };

  const saveAssessment = async () => {
    setAssessState("saving");
    try {
      await patch({ assessment });
      setAssessState("saved");
    } catch {
      setAssessState("error");
    }
  };

  const hideStory = async (story: Story) => {
    const links = story.outlets.map((o) => o.link);
    setD((cur) => (cur ? { ...cur, stories: cur.stories.filter((s) => s.id !== story.id), hiddenCount: cur.hiddenCount + links.length } : cur));
    const res = await fetch(`/api/situations/${id}/hide`, { method: "POST", headers: jsonHeaders, body: JSON.stringify({ links }) });
    if (!res.ok) {
      setError("Couldn't hide that story.");
      await load();
    }
  };

  const restoreHidden = async () => {
    const res = await fetch(`/api/situations/${id}/hide`, { method: "DELETE" });
    if (res.ok) await load();
    else setError("Couldn't restore hidden stories.");
  };

  const addNote = async () => {
    if (!noteText.trim()) return;
    const res = await fetch(`/api/situations/${id}/notes`, { method: "POST", headers: jsonHeaders, body: JSON.stringify({ body: noteText }) });
    if (res.ok) {
      setNoteText("");
      await load();
    } else setError("Couldn't save that note.");
  };

  const deleteNote = async (noteId: string) => {
    if (!window.confirm("Delete this note? This can't be undone.")) return;
    const res = await fetch(`/api/situations/${id}/notes?noteId=${noteId}`, { method: "DELETE" });
    if (res.ok) await load();
    else setError("Couldn't delete that note.");
  };

  const patchSnap = async (day: string, body: { starred?: boolean; annotation?: string }) => {
    const res = await fetch(`/api/situations/${id}/snapshots`, { method: "PATCH", headers: jsonHeaders, body: JSON.stringify({ day, ...body }) });
    if (!res.ok) {
      setError("Couldn't save that change.");
      return;
    }
    setD((cur) => (cur ? { ...cur, snapshots: cur.snapshots.map((s) => (s.day === day ? { ...s, ...body } : s)) } : cur));
  };

  if (notFound) {
    return (
      <div className="stack">
        <Link href="/military" className="back-link">
          <ArrowLeft size={16} /> Back to Military
        </Link>
        <section className="card">
          <h2>Situation not found</h2>
          <p className="meta">It may have been removed, or the link is wrong.</p>
        </section>
      </div>
    );
  }
  if (!d) {
    return (
      <div className="stack">
        <Link href="/military" className="back-link">
          <ArrowLeft size={16} /> Back to Military
        </Link>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : (
          <p className="meta">Loading...</p>
        )}
      </div>
    );
  }

  const sit = d.situation;
  const timeline = [...d.snapshots].reverse().filter((s) => (starredOnly ? s.starred : s.article_count > 0 || s.starred || s.annotation));

  return (
    <div className="stack">
      <Link href="/military" className="back-link">
        <ArrowLeft size={16} /> Back to Military
      </Link>

      <section className="card accent-card accent-blue">
        <div className="toolbar">
          <div>
            <p className="eyebrow">Situation</p>
            <h2>
              {sit.name} {sit.status === "archived" ? <span className="pill">Archived</span> : null}
            </h2>
            <p className="meta">
              Tracking: {sit.keywords.join(", ")}
              {sit.exclude_keywords.length ? ` (ignoring: ${sit.exclude_keywords.join(", ")})` : ""}
            </p>
          </div>
          <div className="toolbar-right wrap">
            <button className="btn" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
              <Pencil size={14} /> Edit
            </button>
            {sit.status === "active" ? (
              <button className="btn" onClick={() => void setStatus("archived")}>
                <Archive size={14} /> Archive
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => void setStatus("active")}>
                <RotateCcw size={14} /> Revive
              </button>
            )}
            <a className="btn" href={`/api/situations/${id}/export`}>
              <Download size={14} /> Export notes
            </a>
          </div>
        </div>
        {sit.status === "archived" ? (
          <p className="small">
            Archived. Notes, pins, and history are kept, and coverage counts keep recording quietly. Revive to put it back on the board.
          </p>
        ) : null}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        {editing ? (
          <div className="inline-form edit-form">
            <label className="field">
              <span>Name</span>
              <input className="input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="field">
              <span>Keywords (separate with commas)</span>
              <input className="input" value={kw} onChange={(e) => setKw(e.target.value)} />
            </label>
            <label className="field">
              <span>Ignore articles containing (optional)</span>
              <input className="input" value={exKw} onChange={(e) => setExKw(e.target.value)} placeholder="sports, recipe" />
            </label>
            <p className="small">A keyword matches the start of a word, so &quot;iran&quot; also finds &quot;Iranian&quot;.</p>
            <div className="row-actions">
              <button className="btn btn-primary" onClick={() => void saveEdit()} disabled={!name.trim() || !kw.trim()}>
                Save changes
              </button>
              <button className="btn" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="card">
        <div className="toolbar">
          <div>
            <h2>Running assessment</h2>
            <p className="meta">Your current read on the situation. Edit it any time; the dated log below keeps the history.</p>
          </div>
          <span className="small" aria-live="polite">
            {assessState === "saved" ? "Saved" : assessState === "dirty" ? "Unsaved changes" : assessState === "saving" ? "Saving..." : "Couldn't save"}
          </span>
        </div>
        <textarea
          className="note-box assess-box"
          value={assessment}
          onChange={(e) => {
            setAssessment(e.target.value);
            setAssessState("dirty");
          }}
          maxLength={20000}
          placeholder="What is happening, what matters, what to watch next..."
        />
        <div className="note-actions">
          <span className="small">{assessment.length.toLocaleString()} / 20,000</span>
          <button className="btn btn-primary" onClick={() => void saveAssessment()} disabled={assessState === "saving" || assessState === "saved"}>
            Save assessment
          </button>
        </div>
      </section>

      <section className="card accent-card accent-green">
        <div className="toolbar">
          <div>
            <h2>Coverage right now</h2>
            <p className="meta">
              {d.articleCount} articles from {d.outletCount} outlets in the last 24 hours. Use the eye button to remove a story that
              doesn&apos;t belong here.
            </p>
          </div>
          {d.hiddenCount ? (
            <button className="btn" onClick={() => void restoreHidden()}>
              Restore {d.hiddenCount} hidden
            </button>
          ) : null}
        </div>
        {!d.stories.length ? <p className="meta">Nothing matching in the last 24 hours.</p> : null}
        <div className="story-list">
          {d.stories.map((s, i) => (
            <StoryBlock
              key={s.id}
              story={s}
              size={i === 0 ? "mid" : "small"}
              situationId={id}
              actions={
                <button
                  type="button"
                  className="pin-btn"
                  title="Not relevant to this situation"
                  aria-label={`Not relevant: ${s.headline}`}
                  onClick={() => void hideStory(s)}
                >
                  <EyeOff size={16} aria-hidden />
                </button>
              }
            />
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Coverage intensity over time</h2>
        <p className="meta">
          How many matching articles the news produced each day. This measures how much the topic is being covered, not how serious the
          conflict is.
        </p>
        <TrendChart snaps={d.snapshots} />
        <h3 className="sub-h">Last 60 days</h3>
        <HeatStrip snaps={d.snapshots} />
      </section>

      <section className="card">
        <div className="toolbar">
          <div>
            <h2>Timeline</h2>
            <p className="meta">Each day&apos;s top story. Star the days that mattered and add your own note.</p>
          </div>
          <label className="check">
            <input type="checkbox" checked={starredOnly} onChange={(e) => setStarredOnly(e.target.checked)} /> Starred only
          </label>
        </div>
        {!timeline.length ? <p className="meta">{starredOnly ? "No starred days yet." : "No history yet. Each day with coverage adds an entry."}</p> : null}
        <ol className="timeline">
          {timeline.slice(0, timelineMax).map((s) => (
            <li key={s.day} className="tl-item">
              <div className="tl-top">
                <strong>{shortDate(s.day)}</strong>
                <span className="small">
                  {s.article_count} articles{s.top_outlets > 1 ? `, top story in ${s.top_outlets} outlets` : ""}
                </span>
                <button
                  type="button"
                  className={s.starred ? "pin-btn pinned" : "pin-btn"}
                  aria-pressed={s.starred}
                  aria-label={s.starred ? `Unstar ${shortDate(s.day)}` : `Star ${shortDate(s.day)}`}
                  title={s.starred ? "Unstar" : "Star this day"}
                  onClick={() => void patchSnap(s.day, { starred: !s.starred })}
                >
                  <Star size={16} aria-hidden />
                </button>
              </div>
              {s.top_headline ? (
                s.top_link ? (
                  <a href={s.top_link} target="_blank" rel="noreferrer noopener" className="tl-headline">
                    {s.top_headline}
                  </a>
                ) : (
                  <p className="tl-headline">{s.top_headline}</p>
                )
              ) : null}
              <AnnotationField value={s.annotation} onSave={(v) => patchSnap(s.day, { annotation: v })} />
            </li>
          ))}
        </ol>
        {timeline.length > timelineMax ? (
          <button className="btn" onClick={() => setTimelineMax((n) => n + 14)}>
            Show more
          </button>
        ) : null}
      </section>

      <section className="card">
        <h2>Notes log</h2>
        <p className="meta">Dated entries that never expire. Newest first.</p>
        <textarea
          className="note-box"
          style={{ minHeight: "7rem" }}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          maxLength={5000}
          placeholder="Add a dated note..."
        />
        <div className="note-actions">
          <span className="small">{noteText.length.toLocaleString()} / 5,000</span>
          <button className="btn btn-primary" onClick={() => void addNote()} disabled={!noteText.trim()}>
            Add note
          </button>
        </div>
        <ul className="notes">
          {d.notes.map((n) => (
            <li key={n.id} className="note-item">
              <div className="tl-top">
                <strong className="small">{stamp(n.created_at)}</strong>
                <button className="icon-btn small-icon" aria-label="Delete note" title="Delete note" onClick={() => void deleteNote(n.id)}>
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="note-body">{n.body}</p>
            </li>
          ))}
          {!d.notes.length ? <li className="meta">No notes yet.</li> : null}
        </ul>
      </section>
    </div>
  );
}

function AnnotationField({ value, onSave }: { value: string; onSave: (v: string) => Promise<void> }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <input
      className="input tl-note"
      value={text}
      maxLength={2000}
      placeholder="Add a note for this day..."
      aria-label="Note for this day"
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        if (text !== value) void onSave(text);
      }}
    />
  );
}
