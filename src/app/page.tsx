import Link from "next/link";
import {
  ArrowRight,
  Award,
  Box,
  Building2,
  CheckCircle2,
  Clock,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
  Wrench,
} from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import { CORE_SERVICES } from "@/data/services";
import { UK_AREAS } from "@/data/areas";
import { CUSTOMER_REVIEWS } from "@/data/reviews";
import { BLOG_POSTS } from "@/data/blog";
import { Badge, Card } from "@/components/ui/Card";
import { HeroQuickStart } from "@/components/sections/HeroQuickStart";
import { TrustStrip } from "@/components/sections/TrustStrip";
import { VanGuideSection } from "@/components/sections/VanGuideSection";
import { PricingComparisonSection } from "@/components/sections/PricingComparisonSection";

const SERVICE_ICONS = [
  Home,
  Building2,
  Box,
  Wrench,
  Truck,
  Sparkles,
];

export default function HomePage() {
  return (
    <>
      {/* 1. SPLIT HERO + QUICK POSTCODE STARTER */}
      <section className="relative overflow-hidden bg-brand-purple text-white">
        <div
          className="absolute inset-0 bg-cover bg-[position:72%_25%] md:bg-[position:65%_center] opacity-55"
          style={{ backgroundImage: "url('/images/hero-movers.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-brand-purple/95 via-brand-purple/85 to-brand-purple/60"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <Badge variant="orange" className="mb-5 px-3.5 py-1.5 text-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Fixed-Price UK Removals • £50,000 Transit Cover</span>
              </Badge>

              <h1 className="font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] leading-[1.08]">
                Fixed-Price UK Moves.{" "}
                <span className="text-brand-orange">Packed, Loaded &amp; Done Properly.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-slate-200">
                Enter your postcodes, tweak our pre-filled room inventory with
                live van space checking, and lock a clear fixed price across
                Central Belt Scotland, Greater London, and Nationwide UK — with
                zero hourly stair meters or shared vans.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2.5 text-sm text-slate-100">
                {[
                  "Fixed Tiers From £275",
                  "First 15 Miles Included Free",
                  "No Hourly Stair Meter",
                  "Dedicated Local Crew",
                ].map((item) => (
                  <span key={item} className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-brand-orange shrink-0" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm hover:bg-white/20 active:scale-[0.98] transition-all"
                >
                  <MessageCircle className="h-4 w-4 text-whatsapp" />
                  <span>WhatsApp Photos for Fast Help</span>
                </a>
                <a
                  href={BRAND.phoneHref}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-slate-100 hover:bg-white/10 transition-all"
                >
                  <Phone className="h-4 w-4 text-brand-orange" />
                  <span>{BRAND.phoneDisplay}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroQuickStart />
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-PILLAR TRUST BAR */}
      <TrustStrip />

      {/* 3. UNIFIED TRANSPARENT PRICING & USABLE FLEET GUIDE */}
      <VanGuideSection />

      {/* 4. HOW YOUR FIXED QUOTE WORKS + HOURLY VS FIXED COMPARISON */}
      <PricingComparisonSection />

      {/* 5. COMPLETE PROPERTY MOVES, PACKING & 6-SERVICE GRID */}
      <section className="bg-brand-muted py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-5">
              <Badge variant="orange">Tailored Around Your Move</Badge>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
                Every Move Supported — From Studio Flats to Full Family Homes
              </h2>
              <p className="text-base leading-relaxed text-slate-600">
                Start with a Studio / 1-Bed 3.5t Luton van (from £275, 15 m³
                usable space with 5 large items included), step up to a 2-Bed
                Luton / Maxi (£375, 18 m³) or 3-Bed dual-van / 7.5t lorry (£500,
                30 m³), and add Full Pack &amp; Move (+£250–£450) or £35/item
                dismantling inside your quote.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/quote"
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-5 py-3 text-sm font-semibold text-white hover:bg-brand-orange-hover active:scale-[0.98] transition-all"
                >
                  <span>Build Your Quote</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 active:scale-[0.98] transition-all"
                >
                  <span>Explore All Services</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="reveal-on-scroll relative overflow-hidden rounded-2xl border border-slate-200 shadow-elevated">
                <img
                  src="/images/service-home.jpg"
                  alt="Vectoremovals uniformed crew carefully carrying wrapped living room furniture"
                  className="h-72 sm:h-80 w-full object-cover"
                />
                <div className="absolute bottom-4 left-4 rounded-xl bg-brand-purple/95 px-4 py-3 text-white shadow-lg backdrop-blur-sm border border-white/10">
                  <div className="flex items-center gap-2.5">
                    <Award className="h-6 w-6 text-brand-orange" />
                    <div>
                      <p className="font-heading text-sm font-bold">
                        £50,000 Transit Insured
                      </p>
                      <p className="text-xs text-slate-300">
                        Homes, Flats, Full Packing &amp; Offices
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_SERVICES.map((svc, idx) => {
              const Icon = SERVICE_ICONS[idx] || Truck;
              return (
                <Link
                  key={svc.slug}
                  href={`/quote?type=${svc.quoteType}`}
                  className="card-interactive reveal-on-scroll group rounded-2xl border border-slate-200 bg-white p-5 hover:border-brand-orange"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-purple text-white group-hover:bg-brand-orange transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-bold text-slate-900 group-hover:text-brand-purple">
                    {svc.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {svc.shortDesc}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. VERIFIED UK REVIEWS + INSTANT COVERAGE SNAPSHOT */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-orange">
                  <span>★★★★★</span>
                  <span className="text-brand-purple">
                    {BRAND.googleRating} / 5 Customer Satisfaction ({BRAND.googleReviewCount}+ UK Moves)
                  </span>
                </div>
                <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
                  Trusted Across Scotland, London &amp; the UK
                </h2>
              </div>
              <Link
                href="/reviews"
                className="inline-flex items-center gap-2 text-sm font-bold text-brand-orange hover:underline"
              >
                <span>Read All Reviews</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {CUSTOMER_REVIEWS.slice(0, 3).map((review) => (
                <Card
                  key={review.id}
                  className="card-interactive reveal-on-scroll flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-bold text-brand-orange text-sm">
                        ★★★★★
                      </span>
                      <span>{review.date}</span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-700">
                      &ldquo;{review.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <p className="font-heading text-sm font-bold text-slate-900">
                      {review.author}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                      <span>
                        {review.location} • {review.moveType}
                      </span>
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Instant Coverage Snapshot */}
          <div className="rounded-2xl border border-slate-200 bg-brand-slate p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <Badge variant="purple">Where We Operate</Badge>
                <h3 className="mt-2 font-heading text-2xl font-bold text-brand-purple">
                  Instant Online Quotes in Scotland &amp; London — Plus UK-Wide Dispatch
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Moves starting in EH, G, FK, KY or Greater London price instantly
                  for any UK destination. All other UK postcodes route to our
                  dedicated Nationwide dispatch team.
                </p>
              </div>
              <Link
                href="/areas"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-orange hover:underline shrink-0"
              >
                <span>View All UK Areas</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {UK_AREAS.slice(0, 4).map((area) => (
                <Link
                  key={area.slug}
                  href={`/areas/${area.slug}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-orange transition-colors"
                >
                  <p className="font-heading text-sm font-bold text-brand-purple">
                    {area.name}
                  </p>
                  <p className="mt-1 text-xs font-medium text-brand-orange">
                    {area.postcodes}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. WHATSAPP FAST-QUOTE HELP STRIP */}
      <section className="bg-whatsapp-soft border-y border-emerald-200 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <Clock className="h-3.5 w-3.5" />
              Fast Human Help
            </span>
            <h2 className="mt-2 font-heading text-2xl font-bold text-slate-900 sm:text-3xl">
              Moving a Piano, 4+ Bed Home, or Need Quick Advice?
            </h2>
            <p className="mt-1 text-sm sm:text-base text-slate-700">
              Send your pickup &amp; drop-off postcodes or a quick video
              walkthrough on WhatsApp for clear human support from our dispatch
              team.
            </p>
          </div>
          <a
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2.5 rounded-xl bg-whatsapp px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-whatsapp-hover transition-colors"
          >
            <MessageCircle className="h-5 w-5" />
            <span>Message on WhatsApp</span>
          </a>
        </div>
      </section>

      {/* 8. MOVING, PACKING & FLEET GUIDES + CLEAN CTA FOOTER */}
      <section className="bg-brand-muted py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
                UK Moving, Packing &amp; Fleet Guides
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Practical checklists, packing advice, and honest Luton capacity
                comparisons before moving day.
              </p>
            </div>
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-sm font-bold text-brand-orange hover:underline"
            >
              <span>View All Guides</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {BLOG_POSTS.slice(0, 3).map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="card-interactive reveal-on-scroll group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card flex flex-col"
              >
                <div className="h-48 overflow-hidden">
                  <img
                    src={post.image}
                    alt={post.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold uppercase tracking-wider text-brand-orange">
                        {post.category}
                      </span>
                      <span className="text-slate-400">{post.readTime}</span>
                    </div>
                    <h3 className="mt-2 font-heading text-lg font-bold text-slate-900 group-hover:text-brand-purple">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {post.excerpt}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-purple group-hover:text-brand-orange">
                    <span>Read Guide</span>
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-brand-purple-dark py-16 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ready to See Your Fixed Moving Price?
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-300">
            Build your room list online in under 2 minutes with automatic route
            mileage, live van space checking, and a 15%–20% refundable booking
            deposit only if you book.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/quote"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-brand-orange px-7 py-3.5 text-base font-bold text-white hover:bg-brand-orange-hover active:scale-[0.98] transition-all"
            >
              <span>Build Instant Quote</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
            <a
              href={BRAND.phoneHref}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-base font-bold text-white hover:bg-white/20"
            >
              <Phone className="h-5 w-5 text-brand-orange" />
              <span>Call {BRAND.phoneDisplay}</span>
            </a>
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-whatsapp px-6 py-3.5 text-base font-bold text-white hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-5 w-5" />
              <span>WhatsApp Us</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
