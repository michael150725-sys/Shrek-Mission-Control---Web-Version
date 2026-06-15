import { NextRequest, NextResponse } from 'next/server';
import { fetchSourceNews, filterLastHours, filterUsIran, sortByDate } from '@/lib/news-utils';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const sourceIds = request.nextUrl.searchParams.get('sources')?.split(',').filter(Boolean);
  const focus = request.nextUrl.searchParams.get('focus');
  const hours = Number(request.nextUrl.searchParams.get('hours') || '24');

  const allItems = sortByDate(await fetchSourceNews(sourceIds));

  let items = allItems;
  if (focus === 'us-iran') items = filterUsIran(items);
  if (hours > 0) items = filterLastHours(items, hours);

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    count: items.length,
    items,
  });
}
