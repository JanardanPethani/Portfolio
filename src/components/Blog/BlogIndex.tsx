// Searchable list of articles. Search and topics live in the URL, so a filtered list can be shared.
"use client";

import React, { useRef } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type BlogSummary,
  filterBlogs,
  sharedTopics,
} from "@/lib/blog-index";
import { useBlogFilter } from "@/lib/use-blog-filter";
import BlogCard from "./BlogCard";
import CategoryFilter from "./CategoryFilter";

// Plain list, also shown before the filters are ready so the articles are in the page's HTML.
export function BlogRows({
  blogs,
  filtered = false,
}: {
  blogs: BlogSummary[];
  filtered?: boolean;
}) {
  return (
    <ul className="group/list border-b border-border">
      {blogs.map((blog, i) => (
        <BlogCard key={blog.slug} blog={blog} lead={i === 0 && !filtered} />
      ))}
    </ul>
  );
}

export default function BlogIndex({ blogs }: { blogs: BlogSummary[] }) {
  const { search, topics, update } = useBlogFilter();
  // Receives focus when a reset removes the button that was pressed.
  const listRef = useRef<HTMLElement>(null);
  const filtered = search.trim() !== "" || topics.length > 0;
  const results = filterBlogs(blogs, search, topics);
  // Topics that arrive by link stay visible so they can be turned off.
  const options = [...new Set([...sharedTopics(blogs), ...topics])];

  // Shows every article again.
  const reset = () => {
    update("", []);
    listRef.current?.focus({ preventScroll: true });
  };

  return (
    <>
      {/* Search and topics */}
      <div className="flex flex-col gap-4 pb-8 lg:flex-row lg:items-center lg:justify-between">
        <search className="relative block lg:w-80">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            name="search"
            aria-label="Search articles"
            placeholder="Search articles"
            autoComplete="off"
            value={search}
            onChange={(e) => update(e.target.value, topics)}
            className="h-11 pl-10 text-base md:text-base"
          />
        </search>
        <CategoryFilter
          categories={options}
          selectedCategories={topics}
          onChange={(topic) =>
            update(
              search,
              topics.includes(topic)
                ? topics.filter((t) => t !== topic)
                : [...topics, topic]
            )
          }
        />
      </div>

      {/* Result count, announced as it changes */}
      <div
        className={filtered ? "flex min-h-11 items-center gap-4 pb-2" : "sr-only"}
      >
        <p role="status" className="fluid text-sm text-muted-foreground">
          {filtered &&
            `${results.length} of ${blogs.length} articles`}
        </p>
        {filtered && results.length > 0 && (
          <Button type="button" variant="link" className="px-0" onClick={reset}>
            Clear
          </Button>
        )}
      </div>

      {/* Matching articles, or a way back when there are none */}
      <section ref={listRef} tabIndex={-1} aria-label="Articles" className="outline-none">
        {results.length > 0 ? (
          <BlogRows blogs={results} filtered={filtered} />
        ) : (
          <div className="border-y border-border py-16">
            <h2 className="fluid text-2xl font-bold [overflow-wrap:anywhere]">
              {search.trim()
                ? `No articles match \u201c${search.trim()}\u201d`
                : "No articles on this topic"}
            </h2>
            <p className="fluid mt-2 text-muted-foreground">
              {search.trim() && topics.length > 0
                ? "Try another word, or turn off the topic filter."
                : "Try another word or topic."}
            </p>
            <Button type="button" className="mt-6 h-11" onClick={reset}>
              Show all articles
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
