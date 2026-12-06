"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUp, FileText, MessageCircle, Phone } from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import { trackEvent } from "@/lib/tracking";
import { cn } from "@/lib/utils";

export function MobileActionBar() {
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Desktop Floating Controls: Back-to-top + WhatsApp */}
      <div className="fixed bottom-5 right-5 z-40 hidden md:flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll back to top"
          title="Back to top"
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-brand-purple shadow-card backdrop-blur hover:bg-brand-purple hover:text-white transition-all duration-200 active:scale-95",
            showBackToTop
              ? "opacity-100 translate-y-0 pointer-events-auto"
              : "opacity-0 translate-y-3 pointer-events-none"
          )}
        >
          <ArrowUp className="h-4 w-4" />
        </button>

        <a
          href={getWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackEvent("whatsapp_click", { location: "floating_desktop" })
          }
          title="Chat with Vectoremovals on WhatsApp"
          aria-label="Chat with Vectoremovals on WhatsApp"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-whatsapp text-white whatsapp-pulse hover:bg-whatsapp-hover transition-transform hover:scale-105 active:scale-95"
        >
          <MessageCircle className="h-6 w-6" />
        </a>
      </div>

      {/* Mobile Sticky 3-Button Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
        <div className="grid grid-cols-3 gap-2 px-3 py-2.5">
          <a
            href={BRAND.phoneHref}
            onClick={() =>
              trackEvent("phone_click", { location: "mobile_sticky_bar" })
            }
            className="flex items-center justify-center gap-1.5 rounded-lg bg-brand-purple px-2 py-2.5 text-xs font-semibold text-white active:scale-[0.97] transition-transform"
          >
            <Phone className="h-3.5 w-3.5 text-brand-orange" />
            <span>Call Now</span>
          </a>
          <a
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackEvent("whatsapp_click", { location: "mobile_sticky_bar" })
            }
            className="flex items-center justify-center gap-1.5 rounded-lg bg-whatsapp px-2 py-2.5 text-xs font-semibold text-white active:scale-[0.97] transition-transform"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
          <Link
            href="/quote"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-brand-orange px-2 py-2.5 text-xs font-semibold text-white active:scale-[0.97] transition-transform"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Instant Quote</span>
          </Link>
        </div>
      </div>
    </>
  );
}
