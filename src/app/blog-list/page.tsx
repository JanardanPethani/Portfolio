// Blogs page: every article, newest first.
import { Suspense } from "react";
import type { Metadata } from "next";
import BlogIndex from "@/components/Blog/BlogIndex";
import BlogRows from "@/components/Blog/BlogRows";
import PageHeader from "@/components/PageHeader";
import { blogSummaries } from "@/lib/blog-summaries";

export const metadata: Metadata = {
  title: "Blogs | Janardan Pethani",
  description:
    "Articles by Janardan Pethani on React, Next.js, JavaScript, testing and web tooling.",
};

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
            <BlogRows blogs={blogSummaries} />
          </>
        }
      >
        <BlogIndex blogs={blogSummaries} />
      </Suspense>
    </div>
  );
}
