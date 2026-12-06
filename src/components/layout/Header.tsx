"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Phone, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/tracking";

const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/areas", label: "UK Areas" },
  { href: "/reviews", label: "Reviews" },
  { href: "/faq", label: "FAQ" },
  { href: "/blog", label: "Guides" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname() || "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200 transition-shadow duration-200",
        scrolled && "shadow-card"
      )}
    >
      {/* Top Utility Bar */}
      <div
        className={cn(
          "hidden bg-brand-purple text-white md:block transition-all duration-200 overflow-hidden",
          scrolled ? "border-b border-white/10" : ""
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-7xl items-center justify-between px-4 text-xs sm:px-6 lg:px-8 transition-all duration-200",
            scrolled ? "py-1.5" : "py-2"
          )}
        >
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

      {/* Main Nav Bar — full nav displays from md (768px+) */}
      <div
        className={cn(
          "mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 transition-all duration-200",
          scrolled ? "py-2.5" : "py-3"
        )}
      >
        <Link
          href="/"
          className="flex shrink-0 items-center"
          aria-label={`${BRAND.name} — ${BRAND.tagline}`}
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo variant="light" />
        </Link>

        <nav
          className="hidden md:flex items-center gap-4 lg:gap-7"
          aria-label="Primary"
        >
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative py-1 text-xs lg:text-sm font-semibold transition-colors whitespace-nowrap",
                  active
                    ? "text-brand-orange after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-brand-orange"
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
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-orange px-4 lg:px-5 py-2.5 text-xs lg:text-sm font-semibold text-white shadow-sm hover:bg-brand-orange-hover active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span>Instant Quote</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <div className="flex items-center gap-2 md:hidden shrink-0">
          <Link
            href="/quote"
            className="hidden sm:inline-flex items-center rounded-lg bg-brand-orange px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-orange-hover active:scale-[0.98] transition-all whitespace-nowrap"
          >
            Instant Quote
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50 active:scale-95 transition-all"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Scroll Progress Indicator */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-slate-100/70 overflow-hidden"
      >
        <div className="header-scroll-progress h-full w-full bg-gradient-to-r from-brand-purple via-brand-orange to-amber-500" />
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white md:hidden animate-in">
          <nav
            className="mx-auto flex max-w-7xl flex-col px-4 py-4 space-y-1"
            aria-label="Mobile Primary"
          >
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-base font-semibold transition-colors flex items-center justify-between",
                    active
                      ? "bg-orange-50 text-brand-orange border-l-4 border-brand-orange"
                      : "text-slate-800 hover:bg-slate-50"
                  )}
                >
                  <span>{link.label}</span>
                  {active && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-orange">
                      Current
                    </span>
                  )}
                </Link>
              );
            })}
            <Link
              href="/about"
              aria-current={pathname === "/about" ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "rounded-lg px-3 py-2.5 text-base font-semibold transition-colors",
                pathname === "/about"
                  ? "bg-orange-50 text-brand-orange border-l-4 border-brand-orange"
                  : "text-slate-800 hover:bg-slate-50"
              )}
            >
              About Us
            </Link>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                href="/quote"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-orange px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-orange-hover"
              >
                <span>Get Instant Quote</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={BRAND.phoneHref}
                onClick={() =>
                  trackEvent("phone_click", { location: "mobile_menu" })
                }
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
