"use client";

import { useEffect, useState } from "react";

const OLD_KEY = "shrek-mission-control-iran-notes";
const DONE_KEY = "amv-iran-notes-imported";

// The old U.S./Iran board kept notes in this browser only. This offers to copy them into the
// Iran situation's notes. The original stays in the browser untouched.
export default function ImportOldNotes() {
  const [text, setText] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "error">("idle");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(OLD_KEY)?.trim();
      const done = window.localStorage.getItem(DONE_KEY);
      if (saved && !done) setText(saved);
    } catch {
      // storage blocked: nothing to import
    }
  }, []);

  if (!text) return null;

  const run = async () => {
    setStatus("busy");
    try {
      const list = await fetch("/api/situations?archived=1", { cache: "no-store" }).then((r) => r.json());
      const iran = (list.situations as { id: string; name: string }[]).find((s) => s.name.toLowerCase().startsWith("iran"));
      if (!iran) throw new Error("no iran");
      const res = await fetch(`/api/situations/${iran.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: `Imported from the old Iran board notes:\n\n${text}`.slice(0, 5000) }),
      });
      if (!res.ok) throw new Error();
      window.localStorage.setItem(DONE_KEY, "1");
      setStatus("done");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section className="card accent-card accent-orange">
      <h2>Notes found from the old Iran board</h2>
      {status === "done" ? (
        <p className="meta">Copied into the Iran situation&apos;s notes. Open the Iran card to see them.</p>
      ) : (
        <>
          <p className="meta">
            This browser still has notes saved on the old board ({text.length} characters). Copy them into the Iran situation
            so they aren&apos;t lost. The original stays here untouched.
          </p>
          {status === "error" ? (
            <p className="form-error" role="alert">
              Couldn&apos;t copy them right now. Try again in a moment.
            </p>
          ) : null}
          <button className="btn btn-primary" onClick={() => void run()} disabled={status === "busy"}>
            {status === "busy" ? "Copying..." : "Copy to Iran notes"}
          </button>
        </>
      )}
    </section>
  );
}
