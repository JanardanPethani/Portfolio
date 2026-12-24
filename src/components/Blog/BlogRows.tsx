// Plain list of articles. The Blogs page also shows it before the filters are ready, so the articles
// are in the page's HTML.
import type { BlogSummary } from "@/lib/blog-index";
import BlogCard from "./BlogCard";

export default function BlogRows({
  blogs,
  filtered = false,
  heading,
}: {
  blogs: BlogSummary[];
  filtered?: boolean;
  heading?: "h2" | "h3";
}) {
  return (
    <ul className="group/list border-b border-border">
      {blogs.map((blog, i) => (
        <BlogCard key={blog.slug} blog={blog} lead={i === 0 && !filtered} heading={heading} />
      ))}
    </ul>
  );
}
