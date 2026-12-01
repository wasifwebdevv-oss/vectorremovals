"use client";

import Link from "next/link";
import { MessageCircle, Phone, FileText } from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import { trackEvent } from "@/lib/tracking";

export function MobileActionBar() {
  return (
    <>
      {/* Desktop Floating WhatsApp Button (compact circular button avoids overlapping footer/cards) */}
      <a
        href={getWhatsAppUrl()}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("whatsapp_click", { location: "floating_desktop" })}
        title="Chat with Vectoremovals on WhatsApp"
        aria-label="Chat with Vectoremovals on WhatsApp"
        className="fixed bottom-5 right-5 z-40 hidden md:flex h-12 w-12 items-center justify-center rounded-full bg-whatsapp text-white whatsapp-pulse hover:bg-whatsapp-hover transition-transform hover:scale-105"
      >
        <MessageCircle className="h-6 w-6" />
      </a>

      {/* Mobile Sticky 3-Button Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-3 gap-2 px-3 py-2.5">
          <a
            href={BRAND.phoneHref}
            onClick={() => trackEvent("phone_click", { location: "mobile_sticky_bar" })}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-brand-purple px-2 py-2.5 text-xs font-semibold text-white"
          >
            <Phone className="h-3.5 w-3.5 text-brand-orange" />
            <span>Call Now</span>
          </a>
          <a
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("whatsapp_click", { location: "mobile_sticky_bar" })}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-whatsapp px-2 py-2.5 text-xs font-semibold text-white"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
          <Link
            href="/quote"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-brand-orange px-2 py-2.5 text-xs font-semibold text-white"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Free Quote</span>
          </Link>
        </div>
      </div>
    </>
  );
}
