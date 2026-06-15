'use client';

import { useEffect, useState } from 'react';
import type { NewsItem } from '@/lib/types';

function formatDate(value?: string) {
  if (!value) return 'Unknown time';
  return new Date(value).toLocaleString();
}

function useLocalNotes(key: string) {
  const [value, setValue] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(key);
    if (saved) setValue(saved);
    setHydrated(true);
  }, [key]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(key, value);
  }, [hydrated, key, value]);

  const save = () => window.localStorage.setItem(key, value);
  const clear = () => {
    window.localStorage.removeItem(key);
    setValue('');
  };

  return { value, setValue, save, clear };
}

export default function IranBoard() {
  const [dailySummary, setDailySummary] = useState('Loading daily rollup...');
  const [sixSummary, setSixSummary] = useState('Loading 6-hour rollup...');
  const [dailyItems, setDailyItems] = useState<NewsItem[]>([]);
  const [sixItems, setSixItems] = useState<NewsItem[]>([]);
  const notes = useLocalNotes('shrek-mission-control-iran-notes');

  useEffect(() => {
    const load = async () => {
      try {
        const [dayNewsRes, sixNewsRes, daySummaryRes, sixSummaryFetch] = await Promise.all([
          fetch('/api/news?focus=us-iran&hours=24', { cache: 'no-store' }),
          fetch('/api/news?focus=us-iran&hours=6', { cache: 'no-store' }),
          fetch('/api/summary?focus=us-iran&hours=24', { cache: 'no-store' }),
          fetch('/api/summary?focus=us-iran&hours=6', { cache: 'no-store' }),
        ]);

        if (!dayNewsRes.ok || !sixNewsRes.ok || !daySummaryRes.ok || !sixSummaryFetch.ok) {
          throw new Error('Unable to load Iran board data');
        }

        const [dayNews, sixNews, daySummary, sixSummaryRes] = await Promise.all([
          dayNewsRes.json(),
          sixNewsRes.json(),
          daySummaryRes.json(),
          sixSummaryFetch.json(),
        ]);

        setDailyItems(dayNews.items ?? []);
        setSixItems(sixNews.items ?? []);
        setDailySummary(daySummary.summary ?? 'No daily summary available.');
        setSixSummary(sixSummaryRes.summary ?? 'No 6-hour summary available.');
      } catch {
        setDailyItems([]);
        setSixItems([]);
        setDailySummary('Unable to load daily rollup right now.');
        setSixSummary('Unable to load 6-hour rollup right now.');
      }
    };

    void load();
  }, []);

  return (
    <div className="row">
      <div className="grow stack">
        <section className="card accent-card accent-red">
          <h2>Daily U.S./Iran rollup</h2>
          <p className="summary-box">{dailySummary}</p>
          <div className="rollup-list">
            {dailyItems.map((item) => (
              <a key={`${item.link}-${item.publishedAt}`} className="article-card" href={item.link} target="_blank" rel="noreferrer">
                <h4>{item.title}</h4>
                <p>{item.summary}</p>
                <p className="small">{item.sourceName} · {formatDate(item.publishedAt)}</p>
              </a>
            ))}
          </div>
        </section>

        <section className="card accent-card accent-orange">
          <h2>Last 6 hours</h2>
          <p className="summary-box">{sixSummary}</p>
          <div className="rollup-list">
            {sixItems.map((item) => (
              <a key={`${item.link}-${item.publishedAt}`} className="article-card" href={item.link} target="_blank" rel="noreferrer">
                <h4>{item.title}</h4>
                <p>{item.summary}</p>
                <p className="small">{item.sourceName} · {formatDate(item.publishedAt)}</p>
              </a>
            ))}
          </div>
        </section>
      </div>

      <aside className="card accent-card accent-cyan" style={{ width: 'min(420px, 100%)' }}>
        <h2>Field notes</h2>
        <p className="meta">Local notes panel for your own running assessment. Notes auto-save in this browser every time you type.</p>
        <textarea
          className="note-box"
          value={notes.value}
          onChange={(e) => notes.setValue(e.target.value)}
          placeholder="Track takeaways, timelines, questions, players, claims to verify, and what feels like signal vs. noise."
        />
        <div className="note-actions">
          <button className="btn" onClick={notes.save}>Save notes now</button>
          <button className="btn danger" onClick={notes.clear}>Clear notes</button>
        </div>
      </aside>
    </div>
  );
}
