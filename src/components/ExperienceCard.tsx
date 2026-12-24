// One project on the Experience page: what it was in a sentence, with the full list a click away.
import { ArrowUpRight, Plus } from "lucide-react";
import { formatPeriod, type Project } from "@/lib/experience-data";

export const ExperienceCard = ({ project }: { project: Project }) => {
  return (
    <article
      id={project.id}
      className="scroll-mt-6 border-t border-border py-8 first:border-t-0 lg:first:pt-0"
    >
      {/* Name, dates and link */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="fluid text-[length:clamp(1.5rem,2.4vw,2.25rem)] font-bold leading-tight tracking-tight">
          {project.name}
        </h3>
        {project.link && (
          <a
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-6 items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            Visit <span className="sr-only">{project.name}</span> website
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        )}
      </div>
      <p className="fluid mt-1 text-sm text-muted-foreground">
        {project.role}, {formatPeriod(project.start, project.end)}
      </p>

      {/* Summary and tools */}
      <p className="fluid mt-4 max-w-prose text-pretty text-lg leading-relaxed">
        {project.summary}
      </p>
      <p className="fluid mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">
        <span className="sr-only">Built with </span>
        {project.technologies.join(", ")}
      </p>

      {/* Full list of work */}
      <details className="group mt-4">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          <Plus
            className="size-4 transition-transform group-open:rotate-45 motion-reduce:transition-none"
            aria-hidden="true"
          />
          What I did<span className="sr-only"> on {project.name}</span>
        </summary>
        <ul className="mt-2 max-w-prose list-disc space-y-2 pl-5 text-[0.9375rem] leading-relaxed marker:text-muted-foreground">
          {project.description.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </details>
    </article>
  );
};
