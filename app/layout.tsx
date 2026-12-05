import type { Metadata, Viewport } from "next";
import "@fontsource/cinzel/400.css";
import "@fontsource/cinzel/500.css";
import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/300-italic.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource-variable/source-sans-3";
import "@fontsource/tiro-devanagari-sanskrit/400.css";
import "./globals.css";
import { site } from "@/lib/content";

export const metadata: Metadata = {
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
  themeColor: "#EFE7DA",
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
