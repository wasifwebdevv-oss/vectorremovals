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
  Home,
  MapPin,
  MessageCircle,
  Phone,
  PoundSterling,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Warehouse,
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

const SERVICE_ICONS = [
  Home,
  Building2,
  Warehouse,
  Building2,
  Box,
  Wrench,
  Truck,
  Sparkles,
];

const WHY_US = [
  {
    icon: Clock,
    title: "Reliable & Punctual",
    desc: "We confirm your arrival window ahead of time and send live ETA updates on moving day.",
  },
  {
    icon: ShieldCheck,
    title: "Careful Handling",
    desc: "Quilted transit blankets, mattress bags, floor runners, and ratchet straps on every van.",
  },
  {
    icon: PoundSterling,
    title: "Transparent Fixed Quotes",
    desc: "We capture floors, lifts, and items upfront—so there are zero surprise stair fees.",
  },
  {
    icon: Warehouse,
    title: "Door-to-Vault Storage",
    desc: "Need breathing room between keys? We collect, store in CCTV vaults, and redeliver.",
  },
  {
    icon: CalendarCheck,
    title: "7-Day UK Coverage",
    desc: "Morning, afternoon, evening, weekend, and Bank Holiday moves across Great Britain.",
  },
  {
    icon: Award,
    title: "Insured & Accountable",
    desc: "Full Goods in Transit and Public Liability protection for complete peace of mind.",
  },
];

export default function HomePage() {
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
              <span>5.0 Rated UK Removals & Storage</span>
            </Badge>

            <h1 className="font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
              Stress-Free UK Removals, Man & Van &{" "}
              <span className="text-brand-orange">Storage Solutions</span>
            </h1>

            <p className="mt-5 text-base sm:text-lg leading-relaxed text-slate-200">
              Reliable house removals, flat moves, office relocations, packing,
              furniture assembly, and secure containerised storage across London
              and the UK.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3.5">
              <Link
                href="/quote"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-orange px-7 py-4 text-base font-bold text-white shadow-lg hover:bg-brand-orange-hover transition-colors"
              >
                <span>Get Free Quote</span>
                <ArrowRight className="h-5 w-5" />
              </Link>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/15 px-7 py-4 text-base font-bold text-white backdrop-blur-sm hover:bg-white/25 transition-colors"
              >
                <MessageCircle className="h-5 w-5 text-whatsapp" />
                <span>WhatsApp Fast Quote</span>
              </a>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2 text-sm text-slate-100">
              {[
                "Reply Within 2 Hours",
                "Fixed Transparent Prices",
                "Careful Insured Crew",
                "Nationwide UK Coverage",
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
              Choose Your Move or Storage Plan
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Select the option that matches your move—your quote form will
              pre-select automatically.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {MOVE_TYPE_CARDS.map((card) => (
              <Card
                key={card.id}
                className={`relative flex flex-col justify-between p-6 transition hover:-translate-y-0.5 hover:shadow-elevated ${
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

      {/* 4. COMPLETE MOVING & STORAGE SUPPORT */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-5">
              <Badge variant="orange">Moving • Storage • Solutions</Badge>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
                Complete Property Move & Storage Support Across the UK
              </h2>
              <p className="text-base leading-relaxed text-slate-600">
                Whether you need a single man and van for a studio move, a full
                packing and Luton crew for a family home, or clean indoor
                containerised storage between completion dates, Vectoremovals
                tailors every job around your schedule.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-purple px-5 py-3 text-sm font-semibold text-white hover:bg-brand-purple-light"
                >
                  <span>Explore All Services</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/storage"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  <span>Storage Solutions</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 shadow-elevated">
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
                        Insured UK Specialists
                      </p>
                      <p className="text-xs text-slate-300">
                        Homes, Flats, Offices & Storage
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 8-Service Grid */}
          <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_SERVICES.map((svc, idx) => {
              const Icon = SERVICE_ICONS[idx] || Truck;
              return (
                <Link
                  key={svc.slug}
                  href={`/quote?type=${svc.quoteType}`}
                  className="group rounded-2xl border border-slate-200 bg-brand-slate p-5 transition hover:border-brand-orange hover:bg-white hover:shadow-card"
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
                  className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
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
            <Badge variant="orange">Free UK Quote</Badge>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
              Request Your Free Move or Storage Quote
            </h2>
            <p className="mt-2 text-base text-slate-600">
              See an instant guide range right away and receive your confirmed
              fixed quote within 2 hours.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-card">
                Loading quote calculator…
              </div>
            }
          >
            <QuoteForm />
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
                Trusted Across London & the UK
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
              <Card key={review.id} className="flex flex-col justify-between p-6">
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

      {/* 10. MOVING & STORAGE TIPS */}
      <section className="bg-brand-muted py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
                UK Moving & Storage Guides
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Practical checklists and packing advice to save time and cut
                moving costs.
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
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition hover:shadow-elevated flex flex-col"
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
            Ready to Move or Store Without the Stress?
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-300">
            Lock in a friendly, insured UK crew with transparent pricing 7 days
            a week.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/quote"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-brand-orange px-7 py-3.5 text-base font-bold text-white hover:bg-brand-orange-hover"
            >
              <span>Get Free Quote</span>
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
