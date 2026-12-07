import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Box,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Globe,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  PoundSterling,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Wrench,
} from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import { CORE_SERVICES, MOVE_TYPE_CARDS } from "@/data/services";
import { CUSTOMER_REVIEWS } from "@/data/reviews";
import { BLOG_POSTS } from "@/data/blog";
import { Badge, Card } from "@/components/ui/Card";
import { TrustStrip } from "@/components/sections/TrustStrip";
import { VanGuideSection } from "@/components/sections/VanGuideSection";
import { QuoteForm } from "@/components/quote/QuoteForm";
import { isQuoteTestModeEnabledServer } from "@/server/config/runtimeFlags";

const SERVICE_ICONS = [
  Home,
  Building2,
  Box,
  Wrench,
  Truck,
  Sparkles,
];

const WHY_US = [
  {
    icon: Clock,
    title: "Instant Inventory Quote",
    desc: "Build your room list in minutes for exact cubic capacity (m³), crew count, and guaranteed pricing upfront.",
  },
  {
    icon: ShieldCheck,
    title: "£50,000 Transit Protection",
    desc: "Every move carries £50,000 Goods in Transit & Public Liability cover plus padded blankets, mattress bags & straps.",
  },
  {
    icon: PoundSterling,
    title: "15%–20% Refundable Hold",
    desc: "Reserve your slot via a refundable Stripe card pre-authorisation (£0 fee if unavailable). Remaining balance paid on move day.",
  },
  {
    icon: Wrench,
    title: "Packing & £35 Dismantling",
    desc: "Upgrade to Full Packing & Materials (+£250–£450) or add furniture dismantling & reassembly at £35 per item.",
  },
  {
    icon: Globe,
    title: "Scotland, London & Partner UK",
    desc: "Instant fixed booking in Central Belt Scotland (EH, G, FK, KY) & Greater London for any UK distance, plus Nationwide Partner Dispatch.",
  },
  {
    icon: Award,
    title: "Honest Zero-Stack Rates",
    desc: "Clear 1.15x peak & 1.20x short-notice rates that never stack together, plus bespoke surveys for pianos, safes & 4+ bed homes.",
  },
];

export default function HomePage() {
  const initialTestModeEnabled = isQuoteTestModeEnabledServer();

  return (
    <>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-brand-purple text-white">
        <div
          className="absolute inset-0 bg-cover bg-[position:72%_25%] md:bg-[position:65%_center] opacity-60"
          style={{ backgroundImage: "url('/images/hero-movers.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-brand-purple/95 via-brand-purple/80 to-brand-purple/30"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <Badge variant="orange" className="mb-5 px-3.5 py-1.5 text-xs">
              <Star className="h-3.5 w-3.5 fill-white" />
              <span>5.0 Rated UK Removals • £50,000 Transit Cover</span>
            </Badge>

            <h1 className="font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
              Fixed-Price UK Removals, Packing &{" "}
              <span className="text-brand-orange">Fleet Dispatch</span>
            </h1>

            <p className="mt-5 text-base sm:text-lg leading-relaxed text-slate-200">
              Calculate an instant fixed price from your room-by-room inventory
              across Central Belt Scotland, Greater London, and Nationwide UK —
              with Luton 3.5t & 7.5t crews, packing, and furniture dismantling.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3.5">
              <Link
                href="/quote"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-orange px-7 py-4 text-base font-bold text-white shadow-lg hover:bg-brand-orange-hover active:scale-[0.98] transition-all"
              >
                <span>Build Instant Quote</span>
                <ArrowRight className="h-5 w-5" />
              </Link>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/15 px-7 py-4 text-base font-bold text-white backdrop-blur-sm hover:bg-white/25 active:scale-[0.98] transition-all"
              >
                <MessageCircle className="h-5 w-5 text-whatsapp" />
                <span>WhatsApp Photos</span>
              </a>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2 text-sm text-slate-100">
              {[
                "Instant Online Quotes (From £275)",
                "Fixed Stair Fee • £0/Room",
                "£50,000 Goods in Transit",
                "Dedicated Local Crew Dispatch",
              ].map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-orange shrink-0" />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. UK TRUST & INSURANCE STRIP */}
      <TrustStrip />

      {/* 3. CHOOSE YOUR MOVE TYPE */}
      <section className="bg-brand-muted py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
              Choose Your Move Size & Fixed Tier
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Pick the property size closest to yours — the quote calculator
              pre-selects your Luton fleet capacity automatically.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {MOVE_TYPE_CARDS.map((card) => (
              <Card
                key={card.id}
                className={`card-interactive reveal-on-scroll relative flex flex-col justify-between p-6 ${
                  card.popular
                    ? "border-2 border-brand-orange ring-1 ring-brand-orange/15"
                    : ""
                }`}
              >
                {card.popular && (
                  <span className="absolute -top-3 right-5 rounded-full bg-brand-orange px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                    Popular
                  </span>
                )}

                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                    {card.priceFrom}
                  </span>
                  <h3 className="mt-1.5 font-heading text-xl font-bold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-brand-purple">
                    {card.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {card.description}
                  </p>
                  <ul className="mt-4 space-y-2">
                    {card.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-2 text-xs text-slate-700"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-orange mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <Link
                    href={`/quote?type=${card.id}`}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                      card.popular
                        ? "bg-brand-orange text-white hover:bg-brand-orange-hover"
                        : "bg-brand-purple text-white hover:bg-brand-purple-light"
                    }`}
                  >
                    <span>Request Quote</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 4. COMPLETE PROPERTY MOVES & PACKING */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-5">
              <Badge variant="orange">Inventory-Based Fixed Pricing</Badge>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
                Complete Home, Flat & Office Relocation Support
              </h2>
              <p className="text-base leading-relaxed text-slate-600">
                From Studio & 1-Bed moves on a 3.5t Luton van (from £275 with 5
                bulky items included) to 2-Bed (£375, 7 bulky) and 3-Bed (£500,
                9 bulky) homes with Full Packing (+£250–£450) and £35/item
                dismantling — every move runs with a dedicated crew and fixed
                stair pricing.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-purple px-5 py-3 text-sm font-semibold text-white hover:bg-brand-purple-light active:scale-[0.98] transition-all"
                >
                  <span>Explore All Services</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#quote-form"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 active:scale-[0.98] transition-all"
                >
                  <span>Jump to Calculator</span>
                </a>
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
                        Homes, Flats, Packing & Commercial
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 6-Service Grid */}
          <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_SERVICES.map((svc, idx) => {
              const Icon = SERVICE_ICONS[idx] || Truck;
              return (
                <Link
                  key={svc.slug}
                  href={`/quote?type=${svc.quoteType}`}
                  className="card-interactive reveal-on-scroll group rounded-2xl border border-slate-200 bg-brand-slate p-5 hover:border-brand-orange hover:bg-white"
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

      {/* 5. VISUAL VAN SIZE & RATE GUIDE */}
      <VanGuideSection />

      {/* 6. WHY THE UK CHOOSES VECTOREMOVALS */}
      <section className="bg-brand-purple py-16 sm:py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Why UK Movers Choose Vectoremovals
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Built around punctuality, protective care, and transparent pricing
              from first call to final room placement.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {WHY_US.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="reveal-on-scroll rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-colors hover:bg-white/10 hover:border-white/20"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-orange/20 text-brand-orange">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. WHATSAPP FAST-QUOTE STRIP */}
      <section className="bg-whatsapp-soft border-y border-emerald-200 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <Clock className="h-3.5 w-3.5" />
              Fast WhatsApp Estimate
            </span>
            <h2 className="mt-2 font-heading text-2xl font-bold text-slate-900 sm:text-3xl">
              Prefer a Quick Quote by Message?
            </h2>
            <p className="mt-1 text-sm sm:text-base text-slate-700">
              Send your pickup & drop-off postcodes, moving date, and a few room
              photos on WhatsApp for a rapid estimate.
            </p>
          </div>
          <a
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2.5 rounded-xl bg-whatsapp px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-whatsapp-hover transition-colors"
          >
            <MessageCircle className="h-5 w-5" />
            <span>Get Quote on WhatsApp</span>
          </a>
        </div>
      </section>

      {/* 8. EMBEDDED QUOTE FORM */}
      <section id="quote-form" className="bg-brand-muted py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <Badge variant="orange">Instant UK Quote Builder</Badge>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
              Calculate Your Fixed Removal Quote
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Select your addresses and room inventory to reveal exact Luton
              pricing and reserve your slot with a 15%–20% refundable hold.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-card">
                Loading quote calculator…
              </div>
            }
          >
            <QuoteForm initialTestModeEnabled={initialTestModeEnabled} />
          </Suspense>
        </div>
      </section>

      {/* 9. TRUSTED BY UK CUSTOMERS */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-orange">
                <span>★★★★★</span>
                <span className="text-brand-purple">
                  Rated {BRAND.googleRating}★ by UK Customers
                </span>
              </div>
              <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
                Trusted Across Scotland, London & the UK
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
              <Card key={review.id} className="card-interactive reveal-on-scroll flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-bold text-brand-orange text-sm">
                      ★★★★★
                    </span>
                    <span>{review.date}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    “{review.quote}”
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
      </section>

      {/* 10. MOVING, PACKING & FLEET GUIDES */}
      <section className="bg-brand-muted py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
                UK Moving, Packing & Fleet Guides
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Practical checklists, packing advice, and Luton capacity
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

      {/* 11. BOTTOM CTA BANNER */}
      <section className="bg-brand-purple-dark py-16 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ready to Lock In Your Moving Crew?
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-300">
            Build your fixed inventory quote online in minutes with a 15%–20%
            refundable hold and £50,000 Goods in Transit cover.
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
