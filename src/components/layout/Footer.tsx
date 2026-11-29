"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import { trackEvent } from "@/lib/tracking";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-brand-purple text-slate-200 pb-20 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand */}
          <div className="space-y-4">
            <Link href="/" className="inline-block">
              <img
                src="/brand/logo-dark.png"
                alt={`${BRAND.name} — ${BRAND.tagline}`}
                className="h-12 w-auto object-contain"
              />
            </Link>
            <p className="text-sm leading-relaxed text-slate-300">
              Professional UK house removals, flat moves, man and van,
              packing, and door-to-vault storage solutions across London and
              nationwide.
            </p>
            <div className="space-y-2 pt-1 text-sm">
              <a
                href={BRAND.phoneHref}
                onClick={() => trackEvent("phone_click", { location: "footer" })}
                className="flex items-center gap-2 text-white hover:text-brand-orange transition-colors"
              >
                <Phone className="h-4 w-4 text-brand-orange shrink-0" />
                <span>{BRAND.phoneDisplay}</span>
              </a>
              <a
                href={`mailto:${BRAND.email}`}
                className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
              >
                <Mail className="h-4 w-4 text-brand-orange shrink-0" />
                <span>{BRAND.email}</span>
              </a>
              <div className="flex items-start gap-2 text-slate-300">
                <MapPin className="h-4 w-4 text-brand-orange shrink-0 mt-0.5" />
                <span>{BRAND.serviceCoverage}</span>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/quote" className="hover:text-brand-orange transition-colors">
                  Get a Free Quote
                </Link>
              </li>
              <li>
                <Link href="/areas" className="hover:text-brand-orange transition-colors">
                  UK Coverage Areas
                </Link>
              </li>
              <li>
                <Link href="/reviews" className="hover:text-brand-orange transition-colors">
                  Customer Reviews
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-brand-orange transition-colors">
                  Gallery & Fleet
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-brand-orange transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-brand-orange transition-colors">
                  Moving Tips & Guides
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-brand-orange transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-brand-orange transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Services (clickable links) */}
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Our Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/quote?type=home" className="hover:text-brand-orange transition-colors">
                  House Removals
                </Link>
              </li>
              <li>
                <Link href="/quote?type=small" className="hover:text-brand-orange transition-colors">
                  Man & Van / Flat Moves
                </Link>
              </li>
              <li>
                <Link href="/storage" className="hover:text-brand-orange transition-colors">
                  Storage Solutions
                </Link>
              </li>
              <li>
                <Link href="/quote?type=long-distance" className="hover:text-brand-orange transition-colors">
                  Long Distance UK Moves
                </Link>
              </li>
              <li>
                <Link href="/quote?type=office" className="hover:text-brand-orange transition-colors">
                  Office Relocations
                </Link>
              </li>
              <li>
                <Link href="/quote?type=packing" className="hover:text-brand-orange transition-colors">
                  Packing & Unpacking
                </Link>
              </li>
              <li>
                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("whatsapp_click", { location: "footer" })}
                  className="hover:text-whatsapp transition-colors"
                >
                  WhatsApp Fast Quote
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal & UK Registration */}
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Company & Legal
            </h3>
            <div className="mt-4 space-y-2.5 text-sm text-slate-300">
              <p className="font-semibold text-white">{BRAND.legalName}</p>
              <p className="text-xs leading-relaxed">
                Company No: {BRAND.companyNumber}
                <br />
                {BRAND.registeredAddress}
              </p>
              <ul className="pt-2 space-y-2">
                <li>
                  <Link href="/privacy-policy" className="hover:text-brand-orange transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-brand-orange transition-colors">
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link href="/cookie-policy" className="hover:text-brand-orange transition-colors">
                    Cookie Policy
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="text-slate-400 hover:text-white transition-colors">
                    Staff Leads Inbox
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {year} {BRAND.legalName}. All rights reserved.
          </p>
          <p>{BRAND.tagline} • London & Nationwide UK</p>
        </div>
      </div>
    </footer>
  );
}
