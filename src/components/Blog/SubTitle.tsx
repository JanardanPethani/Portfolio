// Smaller heading inside an article section.
import React from "react";

const SubTitle = ({ children }: { children: React.ReactNode }) => (
  <h3 className="fluid mb-3 mt-9 text-balance text-[1.25rem] font-semibold leading-snug">{children}</h3>
);

export default SubTitle;
