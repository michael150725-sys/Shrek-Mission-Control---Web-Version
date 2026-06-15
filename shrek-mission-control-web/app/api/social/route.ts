import { NextResponse } from 'next/server';
import { NEWS_SOURCES } from '@/lib/sources';

export const dynamic = 'force-dynamic';

export async function GET() {
  const items = NEWS_SOURCES.map((source) => ({
    sourceId: source.id,
    sourceName: source.name,
    homepage: source.homepage,
    social: source.socials ?? {},
    note: 'Direct, real-time multi-platform social post ingestion usually requires official platform APIs or a paid aggregator. This starter build includes quick-launch links and a UI that is ready for those APIs later.',
  }));

  return NextResponse.json({ generatedAt: new Date().toISOString(), items });
}
