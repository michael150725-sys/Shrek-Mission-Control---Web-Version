export const BRAND = {
  name: "AngryMaleVet",
  product: "Mission Control",
} as const;

export const SOCIALS = [
  { id: "substack", label: "Substack", href: "https://angrymalevet.substack.com" },
  { id: "youtube", label: "YouTube", href: "https://www.youtube.com/@AngryMaleVet" },
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/therealangrymalevet/" },
  { id: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@angrymalevet" },
] as const;

export const TABS = [
  { href: "/", label: "Dashboard", icon: "newspaper" },
  { href: "/military", label: "Military", icon: "shield" },
  { href: "/money", label: "Follow the Money", short: "Money", icon: "landmark" },
  { href: "/studio", label: "Studio", icon: "pen" },
  { href: "/resources", label: "Resources", icon: "book" },
] as const;
