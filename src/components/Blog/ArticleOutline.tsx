// Links to an article's headings: beside the text on wide screens, folded above it on small ones.
import { Plus } from "lucide-react";

interface ArticleOutlineProps {
  headings: { id: string; title: string }[];
}

export default function ArticleOutline({ headings }: ArticleOutlineProps) {
  // The same links serve both layouts.
  const links = (
    <ol className="space-y-1">
      {headings.map((heading) => (
        <li key={heading.id}>
          <a
            href={`#${heading.id}`}
            className="block rounded-sm py-1 text-sm leading-snug text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            {heading.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <details className="group mb-10 border-y border-border lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          On this page
          <Plus
            className="size-4 transition-transform group-open:rotate-45 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </summary>
        <nav aria-label="On this page" className="pb-4">
          {links}
        </nav>
      </details>
      <nav
        aria-label="On this page"
        className="sticky top-8 col-start-2 row-start-1 hidden max-h-[calc(100svh-4rem)] self-start overflow-y-auto lg:block"
      >
        <p className="fluid mb-2 text-sm font-medium">On this page</p>
        {links}
      </nav>
    </>
  );
}
