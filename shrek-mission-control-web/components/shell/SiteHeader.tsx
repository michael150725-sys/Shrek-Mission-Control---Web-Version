import Link from "next/link";
import { BRAND } from "@/lib/brand";
import SocialLinks from "./SocialLinks";
import ThemeControls from "./ThemeControls";
import TopTabs from "./TopTabs";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-row">
        <Link href="/" className="brand" aria-label={`${BRAND.name} ${BRAND.product} home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/amv-badge.png" alt="" width={56} height={56} className="brand-badge" />
          <span className="brand-text">
            <span className="brand-name">{BRAND.name}</span>
            <span className="brand-sub">{BRAND.product}</span>
          </span>
        </Link>
        <SocialLinks className="socials-header" />
        <ThemeControls />
      </div>
      <TopTabs />
    </header>
  );
}
