// Main heading inside an article. Its id lets the outline link to it.
import React from "react";
import { headingId } from "@/lib/blog-content";

const TitleSection = ({ children }: { children: React.ReactNode }) => (
  <h2
    id={headingId(children)}
    className="fluid mb-4 mt-14 scroll-mt-8 text-balance text-[length:clamp(1.5rem,2.6vw,2rem)] font-bold leading-tight tracking-tight first:mt-0"
  >
    {children}
  </h2>
);

export default TitleSection;
