// Thin line across the top that shows how much of the article has been read.
"use client";
import { useEffect, useRef } from "react";

export default function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  // Stretches the line to match the scroll position, without re-rendering the page.
  useEffect(() => {
    const update = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const read = room > 0 ? Math.min(window.scrollY / room, 1) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${read})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left scale-x-0 bg-primary"
    />
  );
}
