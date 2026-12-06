import type { Metadata, Viewport } from "next";
import "@fontsource/gloock/400.css";
import "@fontsource-variable/jost/wght.css";
import "@fontsource-variable/jost/wght-italic.css";
import "@fontsource/tiro-devanagari-sanskrit/400.css";
import "@fontsource/eb-garamond/400-italic.css";
import "@fontsource/eb-garamond/500-italic.css";
import "./globals.css";
import { site } from "@/lib/content";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: site.title,
  description: site.description,
  keywords: [
    "classic sandalwood",
    "Santalum album",
    "sandalwood jewellery",
    "red sanders wood",
    "red sanders",
    "red sandalwood",
    "Pterocarpus santalinus",
    "wooden jewellery India",
    "red sanders jewellery",
    "sandalwood gifting India",
    "Santalum Aroma",
  ],
  openGraph: {
    title: site.title,
    description: site.description,
    type: "website",
    siteName: site.name,
  },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#EADFCB",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-wood="white">
      <body>{children}</body>
    </html>
  );
}
