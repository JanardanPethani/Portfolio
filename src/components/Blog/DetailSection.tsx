// A block of article text. Its look comes from the "prose" styles.
import React from "react";

const DetailSection = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-5 space-y-4">{children}</div>
);

export default DetailSection;
