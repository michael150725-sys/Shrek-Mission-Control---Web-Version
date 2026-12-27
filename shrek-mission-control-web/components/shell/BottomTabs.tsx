"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TABS } from "@/lib/brand";
import { TabIcon } from "./icons";
import { isActive } from "./TopTabs";

export default function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav className="tabs-bottom" aria-label="Main">
      {TABS.map((tab) => {
        const label = "short" in tab ? tab.short : tab.label;
        const active = isActive(pathname, tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={active ? "btab active" : "btab"}
            aria-current={active ? "page" : undefined}
          >
            <TabIcon name={tab.icon} size={22} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
