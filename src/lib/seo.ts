import { BRAND } from "@/config/brand";
import type { FaqItem } from "@/data/faqs";

export function buildMovingCompanyJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "MovingCompany",
    name: BRAND.name,
    legalName: BRAND.legalName,
    url: BRAND.siteUrl,
    logo: `${BRAND.siteUrl}/brand/logo-light.png`,
    image: `${BRAND.siteUrl}/images/hero-movers.jpg`,
    description:
      "Professional UK house removals, flat moves, man and van, packing, and door-to-vault storage solutions across London and nationwide UK.",
    telephone: BRAND.phoneDisplay,
    email: BRAND.email,
    areaServed: {
      "@type": "Country",
      name: "United Kingdom",
    },
    priceRange: "££",
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: BRAND.googleRating,
      reviewCount: BRAND.googleReviewCount,
    },
  };
}

export function buildFaqJsonLd(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildServiceJsonLd(name: string, description: string, url: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    provider: {
      "@type": "MovingCompany",
      name: BRAND.name,
      url: BRAND.siteUrl,
    },
    areaServed: {
      "@type": "Country",
      name: "United Kingdom",
    },
    url,
  };
}
