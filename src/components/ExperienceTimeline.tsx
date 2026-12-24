// Experience page body: each company, newest first, with its projects.
import { ArrowUpRight } from "lucide-react";
import { experiences, formatPeriod } from "@/lib/experience-data";
import { ExperienceCard } from "./ExperienceCard";
import PageHeader from "./PageHeader";

export const ExperienceTimeline = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <PageHeader title="Experience">
        I&apos;ve been building web products since December 2020.
      </PageHeader>

      {/* Companies */}
      {experiences.map((company) => (
        <section
          key={company.id}
          id={company.id}
          aria-labelledby={`${company.id}-name`}
          className="mt-14 scroll-mt-6 border-t-2 border-foreground pt-6 first-of-type:mt-0 sm:mt-20 lg:grid lg:grid-cols-[17rem_1fr] lg:gap-12"
        >
          {/* Company name and dates, kept in view while its projects scroll by */}
          <div className="self-start pb-6 lg:sticky lg:top-6">
            <h2
              id={`${company.id}-name`}
              className="fluid text-balance text-xl font-bold leading-snug"
            >
              {company.name}
            </h2>
            <p className="fluid mt-1 text-sm text-muted-foreground">
              {formatPeriod(company.start, company.end)}
            </p>
            <a
              href={company.linkedInLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-6 items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="sr-only">{company.name} on </span>LinkedIn
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>

          {/* Projects */}
          <div className="min-w-0">
            {company.projects.length > 0 ? (
              company.projects.map((project) => (
                <ExperienceCard key={project.id} project={project} />
              ))
            ) : (
              <p className="fluid max-w-prose text-lg leading-relaxed">
                This is my current job. I can&apos;t share project details here
                yet.
              </p>
            )}
          </div>
        </section>
      ))}
    </div>
  );
};
