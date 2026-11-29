import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { UK_AREAS } from "@/data/areas";
import { Badge, Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "UK Coverage Areas — London, Home Counties & Nationwide",
  description:
    "Vectoremovals covers Greater London, Essex, Kent, Surrey, Hertfordshire, Manchester, Birmingham, and nationwide UK house removals & storage.",
};

export default function AreasIndexPage() {
  return (
    <>
      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">Nationwide UK Dispatch</Badge>
          <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            UK Regions We Cover
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-slate-200">
            Local ULEZ-compliant London & South East teams plus dedicated
            direct-load long-distance moves across Great Britain.
          </p>
        </div>
      </section>

      <section className="bg-brand-muted py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {UK_AREAS.map((area) => (
            <Link
              key={area.slug}
              href={`/areas/${area.slug}`}
              className="group"
            >
              <Card className="h-full p-6 flex flex-col justify-between transition group-hover:border-brand-orange group-hover:shadow-elevated">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-orange">
                    <MapPin className="h-4 w-4" />
                    <span>{area.region}</span>
                  </div>
                  <h2 className="mt-2 font-heading text-xl font-bold text-brand-purple">
                    {area.name}
                  </h2>
                  <p className="mt-2 text-xs font-semibold text-slate-500">
                    {area.postcodes}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {area.intro}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-purple group-hover:text-brand-orange">
                  <span>View {area.name} Removals</span>
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
