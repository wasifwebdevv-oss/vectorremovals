import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { BRAND } from "@/config/brand";
import { buildMovingCompanyJsonLd } from "@/lib/seo";
import { AttributionProvider } from "@/components/marketing/AttributionProvider";
import { CookieBanner } from "@/components/marketing/CookieBanner";
import { SiteShell } from "@/components/layout/SiteShell";

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.siteUrl),
  title: {
    default: `${BRAND.name} — Fixed-Price UK House Removals, Packing & Office Moves`,
    template: `%s | ${BRAND.name}`,
  },
  description:
    "Fixed-price UK house & flat removals from £275 across Central Belt Scotland, Greater London, and Nationwide UK. Honest usable Luton 3.5t & 7.5t fleets (15–30 m³), full packing, dismantling, and £50,000 Goods in Transit cover.",
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: BRAND.name,
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      "Fixed-price UK house removals, flat moves, full packing, furniture assembly, and nationwide partner dispatch with £50,000 Goods in Transit insurance.",
    images: ["/images/hero-movers.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — Fixed-Price UK Removals & Packing`,
    description:
      "Build your itemised moving inventory online for an instant fixed quote across Scotland, London & the UK.",
    images: ["/images/hero-movers.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = buildMovingCompanyJsonLd();

  return (
    <html lang="en-GB">
      <body className="min-h-screen flex flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AttributionProvider />
        <SiteShell>{children}</SiteShell>
        <CookieBanner />
      </body>
    </html>
  );
}
