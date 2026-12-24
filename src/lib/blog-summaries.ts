// Every article's summary, newest first. Server only: it reads the full articles.
import { blogData } from "./blog-data";
import type { BlogSummary } from "./blog-index";
import { calculateReadingTime } from "./utils";

export const blogSummaries: BlogSummary[] = blogData
  .map(({ slug, title, publishDate, categories, excerpt, content }) => ({
    slug,
    title,
    publishDate,
    categories,
    excerpt,
    minutes: calculateReadingTime(content),
  }))
  .sort((a, b) => b.publishDate.localeCompare(a.publishDate));
