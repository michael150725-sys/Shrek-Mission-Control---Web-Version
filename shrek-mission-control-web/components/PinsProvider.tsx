"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Pin = {
  id: string;
  link: string;
  title: string;
  source_id: string | null;
  source_name: string | null;
  summary: string | null;
  published_at: string | null;
  pinned_at: string;
  note: string | null;
  situation_id?: string | null;
};

export type PinInput = {
  link: string;
  title: string;
  sourceId?: string;
  sourceName?: string;
  summary?: string;
  publishedAt?: string;
  situationId?: string;
};

type PinsContextValue = {
  pins: Pin[];
  pinnedLinks: Set<string>;
  ready: boolean;
  error: string | null;
  toggle: (input: PinInput) => Promise<void>;
};

const PinsContext = createContext<PinsContextValue | null>(null);

export function usePins(): PinsContextValue {
  const ctx = useContext(PinsContext);
  if (!ctx) throw new Error("usePins must be used inside PinsProvider");
  return ctx;
}

export default function PinsProvider({ children }: { children: React.ReactNode }) {
  const [pins, setPins] = useState<Pin[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/pins", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const json = (await res.json()) as { pins: Pin[] };
      setPins(json.pins);
      setError(null);
    } catch {
      setError("Pins are unavailable right now.");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const pinnedLinks = useMemo(() => new Set(pins.map((p) => p.link)), [pins]);

  const toggle = useCallback(
    async (input: PinInput) => {
      const already = pins.some((p) => p.link === input.link);
      const before = pins;
      // Update the screen first, then confirm with the server. Roll back if the server says no.
      if (already) {
        setPins((cur) => cur.filter((p) => p.link !== input.link));
      } else {
        setPins((cur) => [
          {
            id: `local-${input.link}`,
            link: input.link,
            title: input.title,
            source_id: input.sourceId ?? null,
            source_name: input.sourceName ?? null,
            summary: input.summary ?? null,
            published_at: input.publishedAt ?? null,
            pinned_at: new Date().toISOString(),
            note: null,
            situation_id: input.situationId ?? null,
          },
          ...cur,
        ]);
      }
      try {
        const res = already
          ? await fetch(`/api/pins?link=${encodeURIComponent(input.link)}`, { method: "DELETE" })
          : await fetch("/api/pins", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(input),
            });
        if (!res.ok) throw new Error(String(res.status));
        setError(null);
        if (!already) void reload();
      } catch {
        setPins(before);
        setError("Couldn't save that pin. Try again.");
      }
    },
    [pins, reload],
  );

  const value = useMemo(() => ({ pins, pinnedLinks, ready, error, toggle }), [pins, pinnedLinks, ready, error, toggle]);
  return <PinsContext.Provider value={value}>{children}</PinsContext.Provider>;
}
