"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TABS } from "@/lib/brand";
import { TabIcon } from "./icons";

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export default function TopTabs() {
  const pathname = usePathname();
  return (
    <nav className="tabs-top" aria-label="Main">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={isActive(pathname, tab.href) ? "tab active" : "tab"}
          aria-current={isActive(pathname, tab.href) ? "page" : undefined}
        >
          <TabIcon name={tab.icon} size={17} />
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
