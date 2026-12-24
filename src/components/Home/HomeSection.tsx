// A titled block on the home page with a link to the full page.
import { ArrowRight } from "lucide-react";
import LinkTransition from "../LinkTransition";

interface HomeSectionProps {
  id: string;
  title: string;
  href: string;
  linkText: string;
  children: React.ReactNode;
}

export default function HomeSection({ id, title, href, linkText, children }: HomeSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="mx-auto max-w-6xl scroll-mt-4 px-4 py-14 sm:px-6 sm:py-20"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 pb-5 sm:pb-7">
        <h2
          id={`${id}-title`}
          className="fluid text-[length:clamp(1.75rem,3.4vw,2.75rem)] font-bold leading-tight tracking-tight"
        >
          {title}
        </h2>
        <LinkTransition
          href={href}
          className="group inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {linkText}
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </LinkTransition>
      </div>
      {children}
    </section>
  );
}
