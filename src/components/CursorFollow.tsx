// "To Experience" pill that follows the mouse over the hero. Decorative: the hero handles the click and has a real link.
"use client";
import { cn } from "@/lib/utils";
import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

const CursorFollow: React.FC = () => {
  const followerRef = useRef<HTMLDivElement>(null);
  // Shown only over empty hero space, so it never covers links.
  const [visible, setVisible] = useState(false);

  // Eases the pill towards the pointer.
  useGSAP(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      setVisible(
        !!target?.closest?.("[data-cursor-zone]") && !target.closest("a,button")
      );
      if (!followerRef.current) return;
      gsap.to(followerRef.current, {
        x: e.clientX - 48,
        y: e.clientY - 48,
        duration: 0.35,
        ease: "power2.out",
        overwrite: "auto",
      });
    };
    document.addEventListener("mousemove", handleMouseMove);
    return () => document.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div
      ref={followerRef}
      aria-hidden="true"
      className={cn(
        "cursor-follow-rect pointer-events-none fixed left-0 top-0 z-50 hidden h-10 w-28 select-none items-center justify-center rounded-2xl border border-border bg-background/80 text-xs font-medium text-foreground shadow-lg backdrop-blur-sm transition-opacity duration-200 pointer-fine:flex",
        visible ? "opacity-100" : "opacity-0"
      )}
    >
      To Experience
    </div>
  );
};

export default CursorFollow;
