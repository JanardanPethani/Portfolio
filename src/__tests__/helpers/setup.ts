// Runs before every test file: stands in for parts of Next.js that only exist inside the app.
import { vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  usePathname: () => "/",
}));

// Google fonts are fetched at build time by Next.js, so tests get a plain stand-in.
vi.mock("next/font/google", () => ({
  Sacramento: () => ({ className: "handwriting", style: { fontFamily: "cursive" } }),
}));
