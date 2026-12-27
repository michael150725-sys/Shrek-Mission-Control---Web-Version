import { ArrowUpRight } from "lucide-react";
import { SOCIALS } from "@/lib/brand";

export default function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <ul className={`socials ${className}`.trim()} aria-label="AngryMaleVet on social media">
      {SOCIALS.map((s) => (
        <li key={s.id}>
          <a href={s.href} target="_blank" rel="noreferrer noopener" className="social-pill">
            {s.label}
            <ArrowUpRight size={14} aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
