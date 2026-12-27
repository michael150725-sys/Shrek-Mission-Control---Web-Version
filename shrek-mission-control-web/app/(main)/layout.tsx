import PinsProvider from "@/components/PinsProvider";
import BottomTabs from "@/components/shell/BottomTabs";
import SiteFooter from "@/components/shell/SiteFooter";
import SiteHeader from "@/components/shell/SiteHeader";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <SiteHeader />
      <PinsProvider>
        <main id="content">{children}</main>
      </PinsProvider>
      <SiteFooter />
      <BottomTabs />
    </div>
  );
}
