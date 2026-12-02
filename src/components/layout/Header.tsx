"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/tracking";

const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/storage", label: "Storage" },
  { href: "/areas", label: "UK Areas" },
  { href: "/reviews", label: "Reviews" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname() || "/";

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-slate-200">
      {/* Top Utility Bar */}
      <div className="hidden bg-brand-purple text-white md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 text-slate-200">
            <span className="font-medium text-white">
              {BRAND.serviceCoverage}
            </span>
            <span className="text-white/30">•</span>
            <span>{BRAND.operatingHours}</span>
          </div>
          <a
            href={BRAND.phoneHref}
            onClick={() => trackEvent("phone_click", { location: "top_bar" })}
            className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-brand-orange transition-colors"
          >
            <Phone className="h-3.5 w-3.5 text-brand-orange" />
            <span>{BRAND.phoneDisplay}</span>
          </a>
        </div>
      </div>

      {/* Main Nav Bar — full nav displays from md (768px+) so tablets never look empty */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center"
          aria-label={`${BRAND.name} — ${BRAND.tagline}`}
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo variant="light" />
        </Link>

        <nav className="hidden md:flex items-center gap-4 lg:gap-7" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-xs lg:text-sm font-semibold transition-colors whitespace-nowrap",
                  active
                    ? "text-brand-orange"
                    : "text-slate-700 hover:text-brand-purple"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/quote"
            className="inline-flex items-center justify-center rounded-lg bg-brand-orange px-4 lg:px-5 py-2.5 text-xs lg:text-sm font-semibold text-white shadow-sm hover:bg-brand-orange-hover transition-colors whitespace-nowrap"
          >
            Get Free Quote
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <div className="flex items-center gap-2 md:hidden shrink-0">
          <Link
            href="/quote"
            className="hidden sm:inline-flex items-center rounded-lg bg-brand-orange px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-orange-hover whitespace-nowrap"
          >
            Free Quote
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col px-4 py-4 space-y-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-base font-semibold",
                  pathname === link.href
                    ? "bg-orange-50 text-brand-orange"
                    : "text-slate-800 hover:bg-slate-50"
                )}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/blog"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Moving Tips
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              About Us
            </Link>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <a
                href={BRAND.phoneHref}
                onClick={() => trackEvent("phone_click", { location: "mobile_menu" })}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-purple px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Phone className="h-4 w-4 text-brand-orange" />
                <span>Call {BRAND.phoneDisplay}</span>
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
