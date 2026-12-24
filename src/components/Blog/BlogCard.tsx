// One article in the Blogs index. The whole row is the link.
import React from "react";
import { ArrowRight } from "lucide-react";
import type { BlogSummary } from "@/lib/blog-index";
import { cn, formatDate, formatReadingTime } from "@/lib/utils";
import LinkTransition from "../LinkTransition";

interface BlogCardProps {
  blog: BlogSummary;
  // The newest article is set larger.
  lead?: boolean;
  // Level of the title, to follow the headings around the list.
  heading?: "h2" | "h3";
}

const BlogCard: React.FC<BlogCardProps> = ({
  blog,
  lead = false,
  heading: Heading = "h2",
}) => {
  return (
    <li className="border-t border-border transition-opacity duration-200 group-hover/list:opacity-50 hover:!opacity-100 focus-within:!opacity-100">
      <LinkTransition
        href={`/blog/${blog.slug}`}
        className={cn(
          "group grid gap-x-8 gap-y-2 rounded-sm focus-visible:outline-2 focus-visible:outline-ring md:grid-cols-[8.5rem_1fr_auto]",
          lead ? "py-10 sm:py-14" : "py-7"
        )}
      >
        {/* Date and length */}
        <div className="flex gap-x-3 text-sm text-muted-foreground md:flex-col md:pt-1">
          <time dateTime={blog.publishDate} className="tabular-nums">
            {formatDate(blog.publishDate, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </time>
          <span>{formatReadingTime(blog.minutes)}</span>
        </div>

        {/* Title, summary and topics */}
        <div className="min-w-0">
          <Heading
            className={cn(
              "fluid text-balance font-bold tracking-tight [overflow-wrap:anywhere]",
              lead
                ? "text-[length:clamp(1.875rem,4.6vw,3.75rem)]"
                : "text-[length:clamp(1.25rem,2vw,1.625rem)]",
              // After the size, which would otherwise cancel it.
              "leading-tight"
            )}
          >
            {blog.title}
          </Heading>
          <p
            className={cn(
              "fluid mt-2 max-w-prose text-pretty leading-relaxed text-muted-foreground",
              lead ? "text-lg" : "text-[0.9375rem]"
            )}
          >
            {blog.excerpt}
          </p>
          <p className="fluid mt-3 text-sm">{blog.categories.join(", ")}</p>
        </div>

        <ArrowRight
          className="hidden size-6 self-center transition-transform duration-200 group-hover:translate-x-2 motion-reduce:transition-none md:block"
          aria-hidden="true"
        />
      </LinkTransition>
    </li>
  );
};

export default BlogCard;
