"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Moon, Sun, Type } from "lucide-react";

type Theme = "night" | "brief" | "patriot" | "harbor" | "foundry";
type Mode = "dark" | "light";
type Size = "s" | "m" | "l";

const SIZES: Size[] = ["s", "m", "l"];

function apply(name: string, value: string) {
  document.documentElement.setAttribute(`data-${name}`, value);
  try {
    window.localStorage.setItem(`amv-${name}`, value);
  } catch {
    // Private browsing can block storage. The setting just won't persist.
  }
}

export default function ThemeControls() {
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>("night");
  const [mode, setMode] = useState<Mode>("dark");
  const [size, setSize] = useState<Size>("m");

  useEffect(() => {
    const el = document.documentElement;
    setTheme((el.getAttribute("data-theme") as Theme) || "night");
    setMode((el.getAttribute("data-mode") as Mode) || "dark");
    setSize((el.getAttribute("data-size") as Size) || "m");
  }, []);

  const lock = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="controls" role="group" aria-label="Display settings">
      <select
        className="select"
        aria-label="Theme"
        value={theme}
        onChange={(e) => {
          const next = e.target.value as Theme;
          setTheme(next);
          apply("theme", next);
        }}
      >
        <option value="night">Night Desk</option>
        <option value="brief">Command Brief</option>
        <option value="patriot">Patriot</option>
        <option value="harbor">Harbor</option>
        <option value="foundry">Foundry</option>
      </select>
      <button
        className="icon-btn"
        aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        title={mode === "dark" ? "Light mode" : "Dark mode"}
        onClick={() => {
          const next: Mode = mode === "dark" ? "light" : "dark";
          setMode(next);
          apply("mode", next);
        }}
      >
        {mode === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button
        className="icon-btn"
        aria-label="Change text size"
        title={`Text size: ${size === "s" ? "small" : size === "m" ? "medium" : "large"}`}
        onClick={() => {
          const next = SIZES[(SIZES.indexOf(size) + 1) % SIZES.length];
          setSize(next);
          apply("size", next);
        }}
      >
        <Type size={18} />
      </button>
      <button className="icon-btn" aria-label="Lock the site" title="Lock" onClick={lock}>
        <Lock size={18} />
      </button>
    </div>
  );
}
