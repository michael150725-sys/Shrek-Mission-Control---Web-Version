import { NewsSource } from "./types";

export const NEWS_SOURCES = [
  {
    id: "the-hill",
    name: "The Hill",
    homepage: "https://thehill.com",
    rss: ["https://thehill.com/feed/"],
    socials: {
      x: "https://x.com/thehill",
      instagram: "https://www.instagram.com/thehill/",
      facebook: "https://www.facebook.com/TheHill",
      youtube: "https://www.youtube.com/@thehill",
    },
    usIranKeywords: ["iran", "tehran", "u.s.", "united states", "middle east"],
  },
  {
    id: "abc-news",
    name: "ABC News",
    homepage: "https://abcnews.go.com",
    rss: ["https://abcnews.go.com/abcnews/topstories"],
    socials: {
      x: "https://x.com/ABC",
      instagram: "https://www.instagram.com/abcnews/",
      facebook: "https://www.facebook.com/abcnews",
      youtube: "https://www.youtube.com/@ABCNews",
      tiktok: "https://www.tiktok.com/@abcnews",
    },
    usIranKeywords: ["iran", "tehran", "u.s.", "united states", "middle east"],
  },
  {
    id: "nbc-news",
    name: "NBC News",
    homepage: "https://www.nbcnews.com",
    rss: ["https://feeds.nbcnews.com/nbcnews/public/news"],
    socials: {
      x: "https://x.com/NBCNews",
      instagram: "https://www.instagram.com/nbcnews/",
      facebook: "https://www.facebook.com/NBCNews",
      youtube: "https://www.youtube.com/@NBCNews",
      tiktok: "https://www.tiktok.com/@nbcnews",
    },
    usIranKeywords: ["iran", "tehran", "u.s.", "united states", "middle east"],
  },
  {
    id: "axios",
    name: "Axios",
    homepage: "https://www.axios.com",
    rss: ["https://api.axios.com/feed/"],
    socials: {
      x: "https://x.com/axios",
      instagram: "https://www.instagram.com/axiosnews/",
      facebook: "https://www.facebook.com/AxiosNews",
      youtube: "https://www.youtube.com/@axiosnews",
      tiktok: "https://www.tiktok.com/@axiosnews",
    },
    usIranKeywords: ["iran", "tehran", "u.s.", "united states", "middle east"],
  },

  // New stable tiles
  {
    id: "npr",
    name: "NPR",
    homepage: "https://www.npr.org",
    rss: ["https://feeds.npr.org/1001/rss.xml"],
    socials: {
      x: "https://x.com/NPR",
      instagram: "https://www.instagram.com/npr/",
      facebook: "https://www.facebook.com/npr",
      youtube: "https://www.youtube.com/@npr",
      tiktok: "https://www.tiktok.com/@npr",
    },
    usIranKeywords: [
      "iran",
      "tehran",
      "u.s.",
      "united states",
      "nuclear",
      "middle east",
    ],
  },
  {
    id: "reuters",
    name: "Reuters",
    homepage: "https://www.reuters.com",
    rss: [
      "https://news.google.com/rss/search?q=site:reuters.com&hl=en-US&gl=US&ceid=US:en",
    ],
    socials: {
      x: "https://x.com/Reuters",
      instagram: "https://www.instagram.com/reuters/",
      facebook: "https://www.facebook.com/Reuters",
      youtube: "https://www.youtube.com/user/ReutersVideo",
      tiktok: "https://www.tiktok.com/@reuters",
    },
    usIranKeywords: [
      "iran",
      "tehran",
      "u.s.",
      "united states",
      "middle east",
      "israel",
    ],
  },

  // Keep these, but push them to the end
  {
    id: "ap-news",
    name: "AP News",
    homepage: "https://apnews.com",
    rss: [
      "https://news.google.com/rss/search?q=site:apnews.com&hl=en-US&gl=US&ceid=US:en",
    ],
    socials: {
      x: "https://x.com/AP",
      instagram: "https://www.instagram.com/apnews/",
      facebook: "https://www.facebook.com/APNews",
      youtube: "https://www.youtube.com/@apnews",
      tiktok: "https://www.tiktok.com/@apnews",
    },
    usIranKeywords: ["iran", "tehran", "u.s.", "united states", "middle east"],
  },
  {
    id: "politico",
    name: "POLITICO",
    homepage: "https://www.politico.com",
    rss: [
      "https://news.google.com/rss/search?q=site:politico.com&hl=en-US&gl=US&ceid=US:en",
    ],
    socials: {
      x: "https://x.com/politico",
      instagram: "https://www.instagram.com/politico/",
      facebook: "https://www.facebook.com/politico",
      youtube: "https://www.youtube.com/@politico",
    },
    usIranKeywords: [
      "iran",
      "tehran",
      "u.s.",
      "united states",
      "nuclear",
      "middle east",
    ],
  },
];

export const SOURCE_MAP = Object.fromEntries(
  NEWS_SOURCES.map((source) => [source.id, source]),
);
