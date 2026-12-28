import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@fontsource-variable/league-spartan";
import { Nav } from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Pixeldew Office", template: "%s | Pixeldew Office" },
  description: "Kantor agent AI Pixeldew: konten harian dan brainstorming project.",
  appleWebApp: { capable: true, title: "Pixeldew Office", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#080012",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="antialiased">
      <body className="min-h-dvh">
        <Suspense fallback={null}>
          <Nav />
        </Suspense>
        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-[calc(1rem+env(safe-area-inset-top))] md:pb-12 md:pl-28">{children}</main>
      </body>
    </html>
  );
}
