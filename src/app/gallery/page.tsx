import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge, Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Gallery & Fleet — Vectoremovals UK",
  description:
    "Take a look at our uniformed UK removal teams, Luton vans, protective packing standards, and clean indoor storage facility.",
};

const GALLERY_ITEMS = [
  {
    image: "/images/hero-movers.jpg",
    title: "Luton Fleet & Residential Dispatch",
    caption: "Clean, high-capacity Luton vans loading neatly on UK residential streets.",
  },
  {
    image: "/images/service-home.jpg",
    title: "Protective Home Removals",
    caption: "Wrapped sofas, padded protection, and careful two-person handling indoors.",
  },
  {
    image: "/images/service-storage.jpg",
    title: "Indoor Containerised Storage",
    caption: "Spotless, dry, CCTV-monitored UK storage vaults for short or long stays.",
  },
  {
    image: "/images/service-packing.jpg",
    title: "Fragile & Kitchen Packing",
    caption: "Acid-free kraft wrapping and double-walled labelled boxes for glassware.",
  },
];

export default function GalleryPage() {
  return (
    <>
      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">Fleet, Crew & Storage</Badge>
          <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            Vectoremovals Gallery
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-slate-200">
            See our uniformed crews, protective wrapping workflow, and clean
            containerised UK storage facilities.
          </p>
        </div>
      </section>

      <section className="bg-brand-muted py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {GALLERY_ITEMS.map((item) => (
              <Card key={item.title} className="overflow-hidden">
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
              className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-7 py-3.5 text-base font-bold text-white hover:bg-brand-orange-hover"
            >
              <span>Book Your Move</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
