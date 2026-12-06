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
    default: `${BRAND.name} — UK House Removals, Man & Van & Storage Solutions`,
    template: `%s | ${BRAND.name}`,
  },
  description:
    "Reliable UK house removals, flat moves, man and van, packing, and door-to-vault storage solutions across London and nationwide UK. Fixed transparent quotes in 2 hours.",
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: BRAND.name,
    title: `${BRAND.name} — Moving • Storage • Solutions`,
    description:
      "Fully insured UK removals, packing, and containerised storage across London and nationwide.",
    images: ["/images/hero-movers.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — UK Removals & Storage`,
    description:
      "Stress-free house moves, man and van, and secure storage across the UK.",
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
