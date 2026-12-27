"use client";

import { useEffect, useRef, useState } from "react";
import type { StoryOutlet } from "@/lib/cluster";

// A small numbered link to one outlet's article.
// Desktop: hover or keyboard focus shows a preview, click opens the article.
// Touch: the first tap shows the preview (with an Open link), so a stray tap doesn't leave the page.
export default function Cite({ n, outlet }: { n: number; outlet: StoryOutlet }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const isTouch = () => typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

  return (
    <span
      ref={ref}
      className="cite-wrap"
      onMouseEnter={() => !isTouch() && setOpen(true)}
      onMouseLeave={() => !isTouch() && setOpen(false)}
    >
      <sup>
        <a
          href={outlet.link}
          target="_blank"
          rel="noreferrer noopener"
          className="cite"
          aria-label={`Source ${n}: ${outlet.sourceName}, ${outlet.title}`}
          onFocus={() => !isTouch() && setOpen(true)}
          onBlur={() => !isTouch() && setOpen(false)}
          onClick={(e) => {
            if (isTouch() && !open) {
              e.preventDefault();
              setOpen(true);
            }
          }}
        >
          {n}
        </a>
      </sup>
      {open ? (
        <span className="cite-pop" role="tooltip">
          <strong>{outlet.sourceName}</strong>
          <span>{outlet.title}</span>
          <a href={outlet.link} target="_blank" rel="noreferrer noopener" className="cite-open">
            Open article
          </a>
        </span>
      ) : null}
    </span>
  );
}
