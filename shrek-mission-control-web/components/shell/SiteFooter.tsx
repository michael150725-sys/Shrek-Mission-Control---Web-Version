import { BRAND } from "@/lib/brand";
import FooterStatus from "./FooterStatus";
import SocialLinks from "./SocialLinks";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <SocialLinks />
      <FooterStatus />
      <p className="small">
        {BRAND.name} {BRAND.product}. Headlines link to the original publishers.
      </p>
    </footer>
  );
}
