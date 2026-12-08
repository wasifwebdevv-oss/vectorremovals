import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge, Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Gallery & Fleet — Vectoremovals UK",
  description:
    "Take a look at our uniformed UK removal teams, Luton 3.5t & 7.5t fleets, protective home wrapping standards, and full packing workmanship.",
};

const GALLERY_ITEMS = [
  {
    image: "/images/hero-movers.jpg",
    title: "Luton 3.5t & 7.5t Fleet Dispatch",
    caption:
      "Clean, high-capacity Luton tail-lift vans (15 m³ to 30 m³ usable loading space) loading neatly across UK residential streets.",
  },
  {
    image: "/images/service-home.jpg",
    title: "Protective Home & Flat Removals",
    caption:
      "Wrapped sofas, quilted furniture protection, and trained two- to three-person crews indoors.",
  },
  {
    image: "/images/service-packing.jpg",
    title: "Full Packing & Fragile Care",
    caption:
      "Double-walled boxes, bubble wrap, and kraft cushioning included with our Full Packing (+£250–£450) upgrade.",
  },
  {
    image: "/images/service-home.jpg",
    title: "Bed & Wardrobe Reassembly",
    caption:
      "Clean £35/item dismantling and reassembly with all bolts and brackets bagged and labelled by room.",
  },
];

export default function GalleryPage() {
  return (
    <>
      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">Luton Fleet, Crew & Packing</Badge>
          <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            Vectoremovals Fleet & Crew Gallery
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-slate-200">
            See our uniformed crews, protective transit wrapping workflow, and
            purpose-built Luton fleet in action across Scotland, London, and
            Nationwide routes.
          </p>
        </div>
      </section>

      <section className="bg-brand-muted py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {GALLERY_ITEMS.map((item) => (
              <Card
                key={item.title}
                className="card-interactive reveal-on-scroll overflow-hidden"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-72 w-full object-cover"
                />
                <div className="p-6">
                  <h2 className="font-heading text-xl font-bold text-brand-purple">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">{item.caption}</p>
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
