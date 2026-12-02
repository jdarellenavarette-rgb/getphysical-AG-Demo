import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#161920" },
  ],
};

export const metadata: Metadata = {
  title: { default: "GetPhysical Business Suite", template: "%s | GetPhysical Business Suite" },
  description: "Members, check-in, messaging and sales for gyms and clubs on GetPhysical.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // An explicit choice is stored in a cookie; without one the page follows the system setting.
  const stored = (await cookies()).get("gp_theme")?.value;
  const theme = stored === "dark" || stored === "light" ? stored : undefined;
  return (
    <html lang="en" data-theme={theme}>
      <head>
        {/* The two faces every page needs, fetched early so text does not change face after it appears. */}
        <link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link
          rel="preload"
          href="/fonts/archivo-latin-standard-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin=""
        />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
