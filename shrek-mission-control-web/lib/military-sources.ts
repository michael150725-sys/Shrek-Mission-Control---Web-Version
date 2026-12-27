// Extra feeds for the Military page. The general outlets in sources.ts are used too.
// "verified" feeds were confirmed to return valid RSS when this was written. The rest are the
// publishers' usual feed addresses, but unconfirmed: if one is down or moved it is skipped
// quietly, and the footer status names any that aren't responding.
import type { TopicId } from "./topics";

export type FeedSource = {
  id: string;
  name: string;
  homepage: string;
  rss: string[];
  // Every item from this feed is included in these topics without needing a keyword match.
  topics?: TopicId[];
  verified?: boolean;
  // For outlets that block servers or publish no RSS: headlines come from a Google News search
  // limited to the outlet's site. The " - Outlet" ending Google adds is removed, the summary is
  // left blank (Google only repeats the headline), and old pages are dropped.
  viaGoogleNews?: boolean;
  // With viaGoogleNews: only items whose headline ends with " - <this name>" are kept (the name is then
  // removed). That drops untitled pages and the outlet's regional lifestyle sub-sites.
  googleSourceName?: string;
  // With viaGoogleNews: headlines matching this are skipped (for example reprinted archive pieces).
  skipTitle?: RegExp;
};

const googleNewsFor = (site: string, days: number) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(`site:${site} when:${days}d`)}&hl=en-US&gl=US&ceid=US:en`;

export const MILITARY_SOURCES: FeedSource[] = [
  { id: "va-news", name: "VA News", homepage: "https://news.va.gov", rss: ["https://news.va.gov/feed/"], topics: ["veterans"], verified: true },
  { id: "military-times", name: "Military Times", homepage: "https://www.militarytimes.com", rss: ["https://www.militarytimes.com/arc/outboundfeeds/rss/?outputType=xml"], topics: ["us-conflicts"] },
  { id: "stars-and-stripes", name: "Stars and Stripes", homepage: "https://www.stripes.com", rss: [googleNewsFor("stripes.com", 3)], topics: ["us-conflicts"], viaGoogleNews: true, googleSourceName: "Stars and Stripes", skipTitle: /^from the archives/i },
  { id: "defense-one", name: "Defense One", homepage: "https://www.defenseone.com", rss: ["https://www.defenseone.com/rss/all/"], topics: ["policy"] },
  { id: "breaking-defense", name: "Breaking Defense", homepage: "https://breakingdefense.com", rss: ["https://breakingdefense.com/feed/"], topics: ["policy"] },
  { id: "dod-news", name: "Department of War", homepage: "https://www.war.gov", rss: ["https://www.war.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=945&max=10"], topics: ["us-conflicts"] },
  { id: "isw", name: "Institute for the Study of War", homepage: "https://understandingwar.org", rss: [googleNewsFor("understandingwar.org", 7)], topics: ["international"], viaGoogleNews: true, googleSourceName: "Institute for the Study of War" },
  { id: "kyiv-independent", name: "Kyiv Independent", homepage: "https://kyivindependent.com", rss: ["https://kyivindependent.com/news-archive/rss/"], topics: ["international"] },
];
