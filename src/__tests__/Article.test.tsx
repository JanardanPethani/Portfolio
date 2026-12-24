// Article helpers and the copy button, including a browser that refuses to copy.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import TitleSection from "@/components/Blog/TitleSection";
import CopyButton from "@/components/Blog/CopyButton";
import { dedent, outline } from "@/lib/blog-content";
import { blogData } from "@/lib/blog-data";
import { nextArticles } from "@/lib/blog-index";
import { blogSummaries } from "@/lib/blog-summaries";

afterEach(cleanup);

// Replaces the browser's clipboard.
const setClipboard = (writeText: () => Promise<void>) =>
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });

describe("article helpers", () => {
  it("lists nested headings with their addresses", () => {
    const content = (
      <div>
        <div>
          <TitleSection>Core Technologies</TitleSection>
          <p>Text</p>
          <TitleSection>What is __proto__?</TitleSection>
        </div>
      </div>
    );
    expect(outline(content)).toEqual([
      { id: "core-technologies", title: "Core Technologies" },
      { id: "what-is-proto", title: "What is __proto__?" },
    ]);
  });

  it("gives every heading in every article its own address", () => {
    for (const blog of blogData) {
      const ids = outline(blog.content).map((heading) => heading.id);
      expect(ids.every(Boolean), blog.slug).toBe(true);
      expect(new Set(ids).size, blog.slug).toBe(ids.length);
    }
  });

  it("removes shared indentation from code but keeps its shape", () => {
    expect(dedent("a {\n        b;\n      }\n\n      c")).toBe("a {\n  b;\n}\n\nc");
    expect(dedent("npm install")).toBe("npm install");
  });

  it("suggests two other articles", () => {
    for (const { slug } of blogSummaries) {
      const next = nextArticles(blogSummaries, slug);
      expect(next).toHaveLength(2);
      expect(next.some((blog) => blog.slug === slug)).toBe(false);
    }
  });
});

describe("copy button", () => {
  it("copies the text and says so", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    setClipboard(writeText);
    render(<CopyButton text="npm install" label="Copy" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await screen.findByRole("button", { name: "Copied" });
    expect(screen.getByRole("status").textContent).toBe("Copied");
    expect(writeText).toHaveBeenCalledWith("npm install");
  });

  it("says when the browser refuses", async () => {
    setClipboard(() => Promise.reject(new Error("denied")));
    render(<CopyButton text="npm install" label="Copy" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await screen.findByRole("button", { name: "Couldn’t copy" });
    expect(screen.getByRole("status").textContent).toBe("Couldn’t copy");
  });
});
