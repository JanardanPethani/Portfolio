// The three newest articles on the home page.
import BlogRows from "@/components/Blog/BlogRows";
import { blogSummaries } from "@/lib/blog-summaries";
import HomeSection from "./HomeSection";

export default function HomeWriting() {
  return (
    <HomeSection id="writing" title="Writing" href="/blog-list" linkText="All articles">
      <BlogRows blogs={blogSummaries.slice(0, 3)} filtered heading="h3" />
    </HomeSection>
  );
}
