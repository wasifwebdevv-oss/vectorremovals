import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin, Star } from "lucide-react";
import { BRAND } from "@/config/brand";
import { CUSTOMER_REVIEWS } from "@/data/reviews";
import { Badge, Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Customer Reviews — Rated 5.0★ Across Scotland, London & UK",
  description:
    "Read verified customer reviews from homeowners, flat movers, packing clients, and UK relocations.",
};

export default function ReviewsPage() {
  return (
    <>
      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">
            <Star className="h-3.5 w-3.5 fill-white" />
            <span>
              {BRAND.googleRating}★ Average Rating ({BRAND.googleReviewCount}{" "}
              Moves)
            </span>
          </Badge>
          <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            Trusted by UK Homeowners & Businesses
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-slate-200">
            Punctual arrivals, zero hidden fees, and careful protection for
            furniture, glassware, and commercial equipment.
          </p>
        </div>
      </section>

      <section className="bg-brand-muted py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {CUSTOMER_REVIEWS.map((review) => (
              <Card
                key={review.id}
                className="card-interactive reveal-on-scroll flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-bold text-brand-orange text-base">
                      ★★★★★
                    </span>
                    <span>{review.date}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    “{review.quote}”
                  </p>
                </div>
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="font-heading text-sm font-bold text-slate-900">
                    {review.author}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                    <span>
                      {review.location} • {review.moveType}
                    </span>
                  </p>
                </div>
              </Card>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/quote"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-7 py-3.5 text-base font-bold text-white hover:bg-brand-orange-hover active:scale-[0.98] transition-all"
            >
              <span>Build Instant Quote</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
