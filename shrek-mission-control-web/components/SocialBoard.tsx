'use client';

import { useEffect, useState } from 'react';

type SocialPayload = {
  items: Array<{
    sourceId: string;
    sourceName: string;
    homepage: string;
    social: Partial<Record<'facebook' | 'x' | 'telegram' | 'instagram' | 'tiktok' | 'youtube', string>>;
    note: string;
  }>;
};

const platforms: Array<keyof SocialPayload['items'][number]['social']> = [
  'facebook',
  'x',
  'telegram',
  'instagram',
  'tiktok',
  'youtube',
];

export default function SocialBoard() {
  const [payload, setPayload] = useState<SocialPayload | null>(null);

  useEffect(() => {
    fetch('/api/social', { cache: 'no-store' })
      .then((res) =>
        res.ok ? res.json() : Promise.reject(new Error('Failed to load social sources')),
      )
      .then(setPayload)
      .catch(() => setPayload({ items: [] }));
  }, []);

  return (
    <div className="stack">
      <section className="card accent-card accent-purple">
        <h2>Social media watch floor</h2>
        <p className="meta">
          This tab is wired as a launch pad for official source accounts across Facebook, X,
          Telegram, Instagram, TikTok, and YouTube. Real-time ingestion from those platforms
          usually needs official APIs, auth tokens, or a paid aggregator. This starter build keeps
          the UI ready so you can bolt that on later.
        </p>
      </section>

      <section className="social-grid">
        {payload?.items.map((item) => {
          const availablePlatforms = platforms.filter((platform) => item.social[platform]);

          return (
            <article key={item.sourceId} className="card social-source-card">
              <div className="source-head source-head-large">
                <a
                  href={item.homepage}
                  target="_blank"
                  rel="noreferrer"
                  className="source-link-big"
                  aria-label={`Open ${item.sourceName} website`}
                  title={`Open ${item.sourceName} website`}
                >
                  {item.sourceName} ↗
                </a>
              </div>
              <p className="small">{item.note}</p>
              <div className="social-link-grid">
                {availablePlatforms.map((platform) => (
                  <a
                    key={platform}
                    href={item.social[platform]}
                    target="_blank"
                    rel="noreferrer"
                    className="social-link social-link-active"
                    title={`Open ${item.sourceName} on ${platform}`}
                  >
                    {platform.toUpperCase()}
                  </a>
                ))}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
