// Light list of articles for the Blogs page, plus its search and topic filter.
export interface BlogSummary {
  slug: string;
  title: string;
  publishDate: string;
  categories: string[];
  excerpt: string;
  minutes: number;
}

// Topics covered by at least two articles, most used first. Rarer ones are still found by search.
export function sharedTopics(blogs: BlogSummary[]) {
  const counts = new Map<string, number>();
  blogs
    .flatMap((blog) => blog.categories)
    .forEach((topic) => counts.set(topic, (counts.get(topic) ?? 0) + 1));
  return [...counts]
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([topic]) => topic);
}

// Keeps articles that mention every search word and have at least one chosen topic.
export function filterBlogs(
  blogs: BlogSummary[],
  search: string,
  topics: string[]
) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return blogs.filter((blog) => {
    const text = [blog.title, blog.excerpt, ...blog.categories]
      .join(" ")
      .toLowerCase();
    return (
      words.every((word) => text.includes(word)) &&
      (topics.length === 0 ||
        topics.some((topic) => blog.categories.includes(topic)))
    );
  });
}

// Two articles to read after this one: those sharing the most topics, newest first among equals.
export function nextArticles(blogs: BlogSummary[], slug: string) {
  const topics = blogs.find((blog) => blog.slug === slug)?.categories ?? [];
  const shared = (blog: BlogSummary) =>
    blog.categories.filter((topic) => topics.includes(topic)).length;
  return blogs
    .filter((blog) => blog.slug !== slug)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, 2);
}
