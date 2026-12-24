// Article page: title, details, outline, text, sharing and what to read next.
import React from "react";
import { ArrowLeft } from "lucide-react";
import { outline } from "@/lib/blog-content";
import type { BlogSummary } from "@/lib/blog-index";
import { SITE_URL } from "@/lib/site";
import { formatDate, formatReadingTime } from "@/lib/utils";
import LinkTransition from "../LinkTransition";
import ArticleOutline from "./ArticleOutline";
import BlogRows from "./BlogRows";
import ScrollProgressBar from "./ScrollProgressBar";
import ShareLinks from "./ShareLinks";

interface BlogLayoutProps {
  blog: BlogSummary;
  content: React.ReactNode;
  // Other articles to read next.
  more: BlogSummary[];
}

export default function BlogLayout({ blog, content, more }: BlogLayoutProps) {
  const headings = outline(content);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <ScrollProgressBar />
      <article>
        {/* Title and details */}
        <header className="max-w-4xl pb-10 pt-6 sm:pb-14 sm:pt-12">
          <LinkTransition
            href="/blog-list"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            All articles
          </LinkTransition>
          <h1 className="fluid mt-3 text-balance text-[length:clamp(2rem,5.4vw,4.25rem)] font-extrabold leading-[1.05] tracking-tight [overflow-wrap:anywhere]">
            {blog.title}
          </h1>
          <div className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <time dateTime={blog.publishDate}>{formatDate(blog.publishDate)}</time>
            <span>{formatReadingTime(blog.minutes)}</span>
          </div>
          {/* Each topic opens the list filtered to it */}
          <ul className="mt-1 flex flex-wrap gap-x-4 text-sm" aria-label="Topics">
            {blog.categories.map((topic) => (
              <li key={topic}>
                <LinkTransition
                  href={`/blog-list?categories=${encodeURIComponent(topic)}`}
                  className="inline-flex min-h-8 items-center rounded-sm underline decoration-border underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {topic}
                </LinkTransition>
              </li>
            ))}
          </ul>
        </header>

        {/* Outline and text */}
        <div className="lg:grid lg:grid-cols-[minmax(0,44rem)_14rem] lg:justify-between lg:gap-12">
          {headings.length > 2 && <ArticleOutline headings={headings} />}
          <div className="min-w-0 max-w-[44rem] lg:col-start-1 lg:row-start-1">
            <div className="prose">{content}</div>
            <ShareLinks title={blog.title} url={`${SITE_URL}/blog/${blog.slug}`} />
          </div>
        </div>
      </article>

      {/* Next articles */}
      <section aria-labelledby="more-title" className="mt-20">
        <h2 id="more-title" className="fluid pb-5 text-2xl font-bold tracking-tight">
          Keep reading
        </h2>
        <BlogRows blogs={more} filtered heading="h3" />
      </section>
    </div>
  );
}
