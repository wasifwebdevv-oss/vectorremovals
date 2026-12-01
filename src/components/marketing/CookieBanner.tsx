"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_STORAGE_KEY = "vr_cookie_consent_v1";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      } else if (saved === "granted" && typeof window.gtag === "function") {
        window.gtag("consent", "update", {
          ad_storage: "granted",
          ad_user_data: "granted",
          ad_personalization: "granted",
          analytics_storage: "granted",
        });
      }
    } catch {
      setVisible(true);
    }
  }, []);

  function handleConsent(choice: "granted" | "denied") {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore
    }

    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", {
        ad_storage: choice,
        ad_user_data: choice,
        ad_personalization: choice,
        analytics_storage: choice,
      });
    }

    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      className="fixed bottom-[76px] md:bottom-5 left-4 right-4 md:left-5 md:right-auto md:max-w-sm z-50 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur p-3.5 shadow-elevated"
    >
      <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
        We use essential cookies to keep your quote details safe, and optional
        analytics cookies to improve our UK removals service.{" "}
        <Link
          href="/cookie-policy"
          className="font-semibold text-brand-purple underline hover:text-brand-orange"
        >
          Cookie Policy
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleConsent("granted")}
          className="rounded-lg bg-brand-purple px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-purple-light"
        >
          Accept All
        </button>
        <button
          type="button"
          onClick={() => handleConsent("denied")}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Essential Only
        </button>
      </div>
    </div>
  );
}
