export type TopicId = "us-conflicts" | "international" | "intelligence" | "veterans" | "policy";

export const TOPICS: { id: TopicId; label: string; keywords: string[] }[] = [
  {
    id: "us-conflicts",
    label: "U.S. Conflicts",
    keywords: ["pentagon", "hegseth", "u.s. troops", "us troops", "u.s. forces", "us forces", "u.s. military", "centcom", "indopacom", "navy", "marines", "army", "air force", "space force", "national guard", "airstrike", "carrier strike", "deployment"],
  },
  {
    id: "international",
    label: "International",
    keywords: ["nato", "ukraine", "russia", "china", "taiwan", "north korea", "israel", "gaza", "iran", "houthi", "red sea", "syria", "sudan", "missile", "ceasefire", "invasion", "war"],
  },
  {
    id: "intelligence",
    label: "Intelligence Community",
    keywords: ["cia", "nsa", "fbi", "odni", "director of national intelligence", "intelligence community", "intelligence agency", "fisa", "section 702", "espionage", "spy", "counterintelligence", "cyberattack", "cybersecurity", "gabbard", "ratcliffe"],
  },
  {
    id: "veterans",
    label: "Veterans & Benefits",
    keywords: ["veteran", "veterans affairs", "va benefits", "va claims", "va health", "va clinic", "va hospital", "gi bill", "tricare", "burn pit", "pact act", "disability rating", "service member", "military pay", "retirement pay"],
  },
  {
    id: "policy",
    label: "Policy",
    keywords: ["ndaa", "defense bill", "defense budget", "appropriations", "armed services", "sanctions", "executive order", "war powers", "procurement", "acquisition", "authorization act", "pentagon budget"],
  },
];

export const TOPIC_MAP = Object.fromEntries(TOPICS.map((t) => [t.id, t])) as Record<TopicId, (typeof TOPICS)[number]>;
