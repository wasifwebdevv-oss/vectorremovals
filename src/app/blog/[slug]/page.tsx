import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BLOG_POSTS, getBlogPostBySlug } from "@/data/blog";
import { Badge, Card } from "@/components/ui/Card";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return { title: "Article Not Found" };

  return {
    title: post.title,
    description: post.excerpt,
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  return (
    <article className="bg-brand-muted py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-purple hover:text-brand-orange"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Moving Guides</span>
        </Link>

        <Card className="mt-6 overflow-hidden">
          <img
            src={post.image}
            alt={post.title}
            className="h-64 sm:h-80 w-full object-cover"
          />
          <div className="p-6 sm:p-10">
            <div className="flex items-center gap-3 text-xs">
              <Badge variant="orange">{post.category}</Badge>
              <span className="text-slate-500">
                {post.publishedAt} • {post.readTime}
              </span>
            </div>

            <h1 className="mt-4 font-heading text-3xl font-extrabold text-brand-purple sm:text-4xl">
              {post.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {post.excerpt}
            </p>

            <div className="mt-8 space-y-6 border-t border-slate-100 pt-8">
              {post.sections.map((sec) => (
                <section key={sec.heading}>
                  <h2 className="font-heading text-xl font-bold text-slate-900">
                    {sec.heading}
                  </h2>
                  <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-700">
                    {sec.body}
                  </p>
                </section>
              ))}
            </div>

            <div className="mt-10 rounded-xl bg-brand-purple p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-heading text-lg font-bold">
                  Ready to Calculate Your Fixed Quote?
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  Build your room inventory online for exact Luton fleet
                  capacity and a 15%–20% refundable booking deposit.
                </p>
              </div>
              <Link
                href="/quote"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-brand-orange px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-orange-hover"
              >
                <span>Get Free Quote</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </article>
  );
}
