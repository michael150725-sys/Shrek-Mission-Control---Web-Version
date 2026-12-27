import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "AngryMaleVet Mission Control",
  description: "News, military, and money tracking dashboard for AngryMaleVet.",
  icons: { icon: "/amv-32.png", apple: "/amv-180.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f1114",
};

// Runs before first paint so the saved theme never flashes the wrong colors.
const themeScript = `(function(){var d=document.documentElement;try{d.setAttribute('data-theme',localStorage.getItem('amv-theme')||'night');d.setAttribute('data-mode',localStorage.getItem('amv-mode')||'dark');d.setAttribute('data-size',localStorage.getItem('amv-size')||'m');}catch(e){d.setAttribute('data-theme','night');d.setAttribute('data-mode','dark');d.setAttribute('data-size','m');}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="night" data-mode="dark" data-size="m" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
