import { BookOpen, Landmark, Newspaper, PenLine, Shield } from "lucide-react";

export function TabIcon({ name, size = 18 }: { name: string; size?: number }) {
  switch (name) {
    case "newspaper":
      return <Newspaper size={size} aria-hidden />;
    case "shield":
      return <Shield size={size} aria-hidden />;
    case "landmark":
      return <Landmark size={size} aria-hidden />;
    case "pen":
      return <PenLine size={size} aria-hidden />;
    default:
      return <BookOpen size={size} aria-hidden />;
  }
}
