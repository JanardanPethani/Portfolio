// Projects on the home page. Each row opens the project on the Experience page.
import { ArrowRight } from "lucide-react";
import { experiences, formatPeriod } from "@/lib/experience-data";
import LinkTransition from "../LinkTransition";
import HomeSection from "./HomeSection";

// Every project that can be shown, newest first.
const projects = experiences.flatMap((company) => company.projects);

export default function HomeWork() {
  return (
    <HomeSection id="experience" title="Work" href="/experience" linkText="All experience">
      <ul className="group/list border-b border-border">
        {projects.map((project) => (
          <li
            key={project.id}
            className="border-t border-border transition-opacity duration-200 focus-within:!opacity-100 hover:!opacity-100 group-hover/list:opacity-50"
          >
            <LinkTransition
              href={`/experience#${project.id}`}
              className="group grid items-center gap-x-8 gap-y-2 rounded-sm py-6 focus-visible:outline-2 focus-visible:outline-ring sm:py-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto]"
            >
              <div>
                <h3 className="fluid text-[length:clamp(2rem,5.2vw,4.25rem)] font-extrabold leading-none tracking-tight">
                  {project.name}
                </h3>
                <p className="fluid mt-2 text-sm text-muted-foreground">
                  {formatPeriod(project.start, project.end)}
                </p>
              </div>
              <p className="fluid max-w-prose text-pretty leading-relaxed text-muted-foreground">
                {project.summary}
              </p>
              <ArrowRight
                className="hidden size-6 transition-transform duration-200 group-hover:translate-x-2 motion-reduce:transition-none md:block"
                aria-hidden="true"
              />
            </LinkTransition>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
