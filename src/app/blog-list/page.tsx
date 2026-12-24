// Blogs page: every article, newest first.
import { Suspense } from "react";
import type { Metadata } from "next";
import BlogIndex, { BlogRows } from "@/components/Blog/BlogIndex";
import PageHeader from "@/components/PageHeader";
import { blogData } from "@/lib/blog-data";
import type { BlogSummary } from "@/lib/blog-index";
import { calculateReadingTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Blogs | Janardan Pethani",
  description:
    "Articles by Janardan Pethani on React, Next.js, JavaScript, testing and web tooling.",
};

// Only what the list shows goes to the browser, not the articles themselves.
const blogs: BlogSummary[] = blogData
  .map(({ slug, title, publishDate, categories, excerpt, content }) => ({
    slug,
    title,
    publishDate,
    categories,
    excerpt,
    minutes: calculateReadingTime(content),
  }))
  .sort((a, b) => b.publishDate.localeCompare(a.publishDate));

export default function BlogList() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <PageHeader title="Blogs">
        Guides and notes on React, Next.js, JavaScript, testing and web tooling.
      </PageHeader>
      <Suspense
        fallback={
          <>
            {/* Holds the space the search and topics will take */}
            <div className="h-56 sm:h-28 lg:h-[4.75rem]" aria-hidden="true" />
            <BlogRows blogs={blogs} />
          </>
        }
      >
        <BlogIndex blogs={blogs} />
      </Suspense>
    </div>
  );
}
