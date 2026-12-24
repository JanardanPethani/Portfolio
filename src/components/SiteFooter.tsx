// Site footer with ways to get in touch. Left out on the full-screen photo wall.
"use client";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PROFILES } from "@/lib/profile";

export default function SiteFooter() {
  if (usePathname() === "/photos") return null;

  return (
    <footer className="mt-10 border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 className="fluid text-sm font-normal text-muted-foreground">Get in touch</h2>
        {/* Main contact link */}
        <a
          href={PROFILES.linkedin.href}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-2 inline-block rounded-sm text-[length:clamp(1.75rem,6vw,4.5rem)] font-extrabold leading-tight tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="underline decoration-border decoration-[0.06em] underline-offset-[0.14em] transition-colors group-hover:decoration-current">
            Message me on LinkedIn
          </span>
          {/* The hard space keeps the arrow beside the last word */}
          {"\u00a0"}
          <ArrowUpRight
            className="inline size-[0.8em] align-[-0.08em] transition-transform duration-200 group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </a>
        {/* Name and other profiles */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-sm">
          <p className="fluid text-muted-foreground">Janardan Pethani</p>
          <ul className="flex gap-x-6">
            {[PROFILES.github, PROFILES.instagram].map((profile) => (
              <li key={profile.label}>
                <a
                  href={profile.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {profile.label}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
