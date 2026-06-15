import './globals.css';
import Link from 'next/link';
import { Newspaper, Radar, ScrollText } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Shrek's Mission Control Center",
  description: 'Personal mission-control dashboard for curated breaking news, rollups, and notes.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="shell">
          <header className="topbar">
            <div>
              <p className="eyebrow">Live intelligence-style monitoring</p>
              <h1>Shrek&apos;s Mission Control Center</h1>
            </div>
            <nav className="nav">
              <Link href="/"><Newspaper size={16} /> Dashboard</Link>
              <Link href="/iran"><Radar size={16} /> U.S./Iran</Link>
              <Link href="/social"><ScrollText size={16} /> Social Media</Link>
            </nav>
          </header>
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
