export type NewsSource = {
  id: string;
  name: string;
  homepage: string;
  baseDomain: string;
  category: 'aggregator' | 'publisher';
  rss?: string[];
  fallbackTopicUrl?: string;
  politicsUrl?: string;
  worldUrl?: string;
  usIranKeywords?: string[];
  social?: Partial<Record<'facebook' | 'x' | 'telegram' | 'instagram' | 'tiktok', string>>;
};

export type NewsItem = {
  sourceId: string;
  sourceName: string;
  sourceHomepage: string;
  title: string;
  link: string;
  publishedAt?: string;
  summary?: string;
  image?: string;
};
