"use client";

import { Pin, PinOff } from "lucide-react";
import { usePins, type PinInput } from "./PinsProvider";

export default function PinButton({ item, label = false }: { item: PinInput; label?: boolean }) {
  const { pinnedLinks, toggle } = usePins();
  const pinned = pinnedLinks.has(item.link);
  return (
    <button
      type="button"
      className={pinned ? "pin-btn pinned" : "pin-btn"}
      aria-pressed={pinned}
      aria-label={pinned ? `Unpin: ${item.title}` : `Pin: ${item.title}`}
      title={pinned ? "Unpin" : "Pin to keep"}
      onClick={() => void toggle(item)}
    >
      {pinned ? <PinOff size={16} aria-hidden /> : <Pin size={16} aria-hidden />}
      {label ? <span>{pinned ? "Unpin" : "Pin"}</span> : null}
    </button>
  );
}
