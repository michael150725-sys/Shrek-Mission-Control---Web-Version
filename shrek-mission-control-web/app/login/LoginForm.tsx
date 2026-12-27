"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNextPath } from "@/lib/auth";

const MESSAGES: Record<string, string> = {
  wrong_passcode: "That passcode isn't right. Try again.",
  locked: "Too many wrong tries. Please wait 15 minutes and try again.",
  not_configured: "This site isn't fully set up yet. The passcode setting is missing.",
  network: "Couldn't reach the server. Check your connection and try again.",
  bad_request: "Something went wrong. Reload the page and try again.",
};

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !passcode) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (res.ok) {
        router.replace(safeNextPath(params.get("next")));
        router.refresh();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(MESSAGES[data.error ?? ""] ?? MESSAGES.bad_request);
    } catch {
      setError(MESSAGES.network);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="login-card" onSubmit={submit}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/amv-badge.png" alt="AngryMaleVet" width={96} height={96} className="login-badge" />
      <h1 className="login-title">Mission Control</h1>
      <p className="meta">Enter the passcode to continue.</p>
      <label className="sr-only" htmlFor="passcode">
        Passcode
      </label>
      <input
        id="passcode"
        className="input"
        type="password"
        autoComplete="current-password"
        autoFocus
        value={passcode}
        onChange={(e) => setPasscode(e.target.value)}
        placeholder="Passcode"
      />
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn btn-primary" type="submit" disabled={busy || !passcode}>
        {busy ? "Checking..." : "Enter"}
      </button>
    </form>
  );
}
