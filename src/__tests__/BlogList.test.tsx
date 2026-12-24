// Tests for the Blogs page: order, search, topics, the address bar and the empty state.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useSearchParams, type ReadonlyURLSearchParams } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BlogList from "@/app/blog-list/page";
import { blogData } from "@/lib/blog-data";
import { filterBlogs, sharedTopics } from "@/lib/blog-index";

// Opens the page at an address; returns a way to follow a link to another one.
function openAt(query = "") {
  const visit = (q: string) =>
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams(q) as ReadonlyURLSearchParams);
  visit(query);
  const page = render(<BlogList />);
  return (next: string) => {
    visit(next);
    act(() => page.rerender(<BlogList />));
  };
}
const titles = () =>
  screen.queryAllByRole("listitem").map((item) => item.querySelector("h2")?.textContent);
const box = () => screen.getByRole("searchbox", { name: "Search articles" }) as HTMLInputElement;

describe("blogs page", () => {
  beforeEach(() => window.history.replaceState(null, "", "/blog-list"));
  afterEach(cleanup);

  it("lists every article, newest first", () => {
    openAt();
    expect(titles()).toHaveLength(blogData.length);
    const dates = [...document.querySelectorAll("time")].map((time) => time.dateTime);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("searches titles, summaries and topics, and writes the address", () => {
    openAt();
    fireEvent.change(box(), { target: { value: "docker nest" } });
    expect(titles()).toEqual([expect.stringContaining("NestJS")]);
    expect(screen.getByRole("status").textContent).toBe(`1 of ${blogData.length} articles`);
    expect(window.location.search).toBe("?search=docker+nest");
  });

  it("starts from a shared link and clears both filters", () => {
    openAt("search=jest&categories=Testing");
    expect(box().value).toBe("jest");
    expect(screen.getByRole("button", { name: "Testing" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(titles()).toHaveLength(blogData.length);
    expect(box().value).toBe("");
  });

  it("offers a way back when nothing matches", () => {
    openAt();
    fireEvent.change(box(), { target: { value: "zzz" } });
    expect(titles()).toHaveLength(0);
    expect(screen.getByRole("heading", { name: /No articles match/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show all articles" }));
    expect(titles()).toHaveLength(blogData.length);
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "Articles" }));
  });

  it("keeps typing when the address lags, but follows a menu link", () => {
    const goTo = openAt();
    fireEvent.change(box(), { target: { value: "r" } });
    fireEvent.change(box(), { target: { value: "re" } });
    goTo("search=r");
    expect(box().value).toBe("re");
    goTo("search=re");
    expect(box().value).toBe("re");
    goTo("");
    expect(box().value).toBe("");
    expect(titles()).toHaveLength(blogData.length);
  });

  it("only offers topics that several articles share", () => {
    const blogs = blogData.map((blog) => ({ ...blog, minutes: 1 }));
    sharedTopics(blogs).forEach((topic) =>
      expect(filterBlogs(blogs, "", [topic]).length).toBeGreaterThan(1)
    );
  });
});
