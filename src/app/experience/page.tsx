// Experience page.
import type { Metadata } from "next";
import { ExperienceTimeline } from "@/components/ExperienceTimeline";

export const metadata: Metadata = {
  title: "Experience | Janardan Pethani",
  description:
    "Web products Janardan Pethani has built since December 2020, with the role, dates and tools for each.",
};

export default function Experience() {
  return <ExperienceTimeline />;
}
