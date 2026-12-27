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
};

export const MILITARY_SOURCES: FeedSource[] = [
  { id: "va-news", name: "VA News", homepage: "https://news.va.gov", rss: ["https://news.va.gov/feed/"], topics: ["veterans"], verified: true },
  { id: "military-times", name: "Military Times", homepage: "https://www.militarytimes.com", rss: ["https://www.militarytimes.com/arc/outboundfeeds/rss/?outputType=xml"], topics: ["us-conflicts"] },
  { id: "stars-and-stripes", name: "Stars and Stripes", homepage: "https://www.stripes.com", rss: ["https://www.stripes.com/rss"], topics: ["us-conflicts"] },
  { id: "defense-one", name: "Defense One", homepage: "https://www.defenseone.com", rss: ["https://www.defenseone.com/rss/all/"], topics: ["policy"] },
  { id: "breaking-defense", name: "Breaking Defense", homepage: "https://breakingdefense.com", rss: ["https://breakingdefense.com/feed/"], topics: ["policy"] },
  { id: "dod-news", name: "Department of War", homepage: "https://www.war.gov", rss: ["https://www.war.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=945&max=10"], topics: ["us-conflicts"] },
  { id: "isw", name: "Institute for the Study of War", homepage: "https://understandingwar.org", rss: ["https://www.understandingwar.org/rss.xml"], topics: ["international"] },
  { id: "kyiv-independent", name: "Kyiv Independent", homepage: "https://kyivindependent.com", rss: ["https://kyivindependent.com/news-archive/rss/"], topics: ["international"] },
];
