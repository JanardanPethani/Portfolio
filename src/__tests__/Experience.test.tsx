// Tests for the Experience page: order, content and link names.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import Experience from "@/app/experience/page";
import { experiences, formatPeriod } from "@/lib/experience-data";

describe("experience page", () => {
  afterEach(cleanup);

  it("shows every company and project on one page, current job first", () => {
    render(<Experience />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Experience");
    const companies = screen.getAllByRole("heading", { level: 2 });
    expect(companies.map((h) => h.textContent)).toEqual(experiences.map((c) => c.name));
    expect(experiences[0].end).toBeUndefined();
    experiences
      .flatMap((company) => company.projects)
      .forEach((project) => {
        const card = screen.getByRole("heading", { level: 3, name: project.name }).closest("article")!;
        expect(card.querySelectorAll("details li")).toHaveLength(project.description.length);
      });
  });

  it("gives every link its own name", () => {
    render(<Experience />);
    const names = screen.getAllByRole("link").map((link) => link.textContent);
    expect(new Set(names).size).toBe(names.length);
    const nice = screen.getByRole("heading", { name: "NICE Actimize" }).closest("article")!;
    expect(within(nice).getByRole("link", { name: "Visit NICE Actimize website" })).toBeTruthy();
  });

  it("formats finished and current periods", () => {
    expect(formatPeriod("2024-01", "2025-07")).toBe("Jan 2024 – Jul 2025");
    expect(formatPeriod("2025-08")).toBe("Aug 2025 – Present");
  });
});
