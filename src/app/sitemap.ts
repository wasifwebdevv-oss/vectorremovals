import type { MetadataRoute } from "next";
import { BRAND } from "@/config/brand";
import { UK_AREAS } from "@/data/areas";
import { BLOG_POSTS } from "@/data/blog";
import { LANDING_PAGES } from "@/data/landing-pages";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = BRAND.siteUrl.replace(/\/$/, "");
  const now = new Date();

  const staticRoutes = [
    "",
    "/services",
    "/storage",
    "/quote",
    "/areas",
    "/reviews",
    "/gallery",
    "/faq",
    "/blog",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/cookie-policy",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const areaRoutes = UK_AREAS.map((area) => ({
    url: `${baseUrl}/areas/${area.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const blogRoutes = BLOG_POSTS.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.65,
  }));

  const landingRoutes = LANDING_PAGES.map((lp) => ({
    url: `${baseUrl}/lp/${lp.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...areaRoutes, ...blogRoutes, ...landingRoutes];
}
