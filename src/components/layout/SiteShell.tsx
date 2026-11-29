"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileActionBar } from "@/components/layout/MobileActionBar";
import { BRAND } from "@/config/brand";
import { Phone } from "lucide-react";
import Link from "next/link";
import { trackEvent } from "@/lib/tracking";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const isLandingPage = pathname.startsWith("/lp/");
  const isAdminPage = pathname.startsWith("/admin");

  if (isAdminPage) {
    return <main className="min-h-screen bg-slate-50">{children}</main>;
  }

  if (isLandingPage) {
    return (
      <>
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center">
              <img
                src="/brand/logo-light.png"
                alt={BRAND.name}
                className="h-10 w-auto object-contain"
              />
            </Link>
            <div className="flex items-center gap-3">
              <a
                href={BRAND.phoneHref}
                onClick={() => trackEvent("phone_click", { location: "lp_header" })}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-purple px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-light"
              >
                <Phone className="h-4 w-4 text-brand-orange" />
                <span>{BRAND.phoneDisplay}</span>
              </a>
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileActionBar />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <MobileActionBar />
    </>
  );
}
