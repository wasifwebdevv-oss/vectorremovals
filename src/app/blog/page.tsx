import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BLOG_POSTS } from "@/data/blog";
import { Badge } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "UK Moving Tips, Packing Guides & Fleet Advice",
  description:
    "Expert UK moving checklists, fragile packing guides, Luton 3.5t vs 7.5t fleet comparisons, and fixed-price booking advice from Vectoremovals.",
};

export default function BlogIndexPage() {
  return (
    <>
      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">Resources & Guides</Badge>
          <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            Moving Tips & Fleet Guides
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-slate-200">
            Practical checklists and advice to pack safely, match your home
            to the right Luton or 7.5t capacity, and lock in a fixed quote.
          </p>
        </div>
      </section>

      <section className="bg-brand-muted py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 md:grid-cols-2">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="card-interactive reveal-on-scroll group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card flex flex-col"
            >
              <div className="h-56 overflow-hidden">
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
                    <span className="text-slate-400">
                      {post.publishedAt} • {post.readTime}
                    </span>
                  </div>
                  <h2 className="mt-2 font-heading text-xl font-bold text-slate-900 group-hover:text-brand-purple">
                    {post.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {post.excerpt}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-purple group-hover:text-brand-orange">
                  <span>Read Full Article</span>
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
