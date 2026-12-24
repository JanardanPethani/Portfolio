// One article, built ahead of time for each address.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogLayout from "@/components/Blog/BlogLayout";
import { blogData } from "@/lib/blog-data";
import { nextArticles } from "@/lib/blog-index";
import { blogSummaries } from "@/lib/blog-summaries";

type Props = {
  params: Promise<{ slug: string }>;
};

// The addresses to build.
export const generateStaticParams = () => blogData.map(({ slug }) => ({ slug }));

// Search and sharing details for the article.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const blog = blogData.find((post) => post.slug === slug);
  if (!blog) return { title: "Page not found | Janardan Pethani" };

  const { title, excerpt: description, categories, publishDate, thumbnail } = blog;
  const url = `/blog/${slug}`;
  return {
    title: `${title} | Janardan Pethani`,
    description,
    keywords: categories,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: publishDate,
      authors: ["Janardan Pethani"],
      url,
      images: [{ url: thumbnail, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [thumbnail] },
  };
}

export default async function BlogPage({ params }: Props) {
  const { slug } = await params;
  const blog = blogData.find((post) => post.slug === slug);
  const summary = blogSummaries.find((post) => post.slug === slug);
  if (!blog || !summary) notFound();

  return (
    <BlogLayout
      blog={summary}
      content={blog.content}
      more={nextArticles(blogSummaries, slug)}
    />
  );
}
