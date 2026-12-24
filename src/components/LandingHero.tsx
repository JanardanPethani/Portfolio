// Home page hero: animated portrait, name, one-line pitch and links.
"use client";
import { motion, MotionConfig } from "framer-motion";
import InteractiveFace from "@/components/InteractiveFace";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import styles from "./LandingHero.module.css";
import CursorFollow from "./CursorFollow";
import TextHighlight from "./TextHighlight";
import LinkTransition from "./LinkTransition";
import { Button } from "@/components/ui/button";
import { PROFILES } from "@/lib/profile";

// Entrance animations for the portrait, the text column and the name.
const leftVariants = {
  hidden: { opacity: 0, x: -60 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.9, ease: [0.4, 0, 0.2, 1] as const },
  },
};
const rightVariants = {
  hidden: { opacity: 0, x: 60 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.9, ease: [0.4, 0, 0.2, 1] as const },
  },
};
const textVariants = {
  hidden: { opacity: 0, y: 30, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 1.1, ease: [0.4, 0, 0.2, 1] as const },
  },
};

// Profile links, written out because brand icons are no longer in the icon set.
const SOCIALS = [
  { ...PROFILES.github, testId: "github-link" },
  { ...PROFILES.linkedin, testId: "linkedin-link" },
];

function LandingHero() {
  // Plays the shine across the name once on load.
  const [shineOnce, setShineOnce] = useState(true);
  const shineRef = useRef<HTMLSpanElement>(null);

  // Drops the shine class when it ends so hovering can replay it.
  useEffect(() => {
    if (!shineOnce || !shineRef.current) return;
    const node = shineRef.current as HTMLSpanElement;
    const handleAnimationEnd = () => setShineOnce(false);
    node.addEventListener("animationend", handleAnimationEnd);
    return () => node.removeEventListener("animationend", handleAnimationEnd);
  }, [shineOnce]);

  // Mouse clicks on empty space scroll to the work below, as the pill promises. Touch has no pill, so it ignores them.
  const handleMainClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('a,button,[role="button"],[role="link"]')) return;
    if (window.matchMedia("(hover: none)").matches) return;
    document.getElementById("experience")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    // Visitors who ask for less motion get plain fades.
    <MotionConfig reducedMotion="user">
      <CursorFollow />
      <section
        className="mx-auto flex min-h-[calc(100svh-50px)] max-w-[96rem] flex-col items-center justify-center gap-6 overflow-x-clip [@media(min-height:700px)]:min-h-[calc(100svh-11rem)] px-4 py-4 beside:flex-row beside:gap-8 lg:gap-16"
        onClick={handleMainClick}
        data-cursor-zone
        data-testid="landing-hero-main"
      >
        {/* Portrait */}
        <motion.div
          className="flex w-full items-center justify-center beside:w-auto beside:min-w-0 beside:flex-1"
          initial="hidden"
          animate="visible"
          variants={leftVariants}
          data-testid="landing-hero-left"
        >
          <InteractiveFace className="h-[clamp(9rem,100svh-26rem,38svh)] max-w-full drop-shadow-xl beside:h-[min(74svh,46rem)]" />
        </motion.div>
        {/* Text and links */}
        <motion.div
          className="flex w-full flex-col items-center text-center beside:w-auto beside:min-w-0 beside:flex-[1.3] lg:flex-1 beside:items-start beside:text-left"
          initial="hidden"
          animate="visible"
          variants={rightVariants}
          data-testid="landing-hero-right"
        >
          <motion.h1
            className="font-extrabold"
            initial="hidden"
            animate="visible"
            variants={textVariants}
            data-testid="landing-hero-title"
          >
            <TextHighlight>
              {/* Sized here because a global rule shrinks every h1 on small screens. */}
              <span
                ref={shineRef}
                className={`${styles.heroUnderline} ${
                  shineOnce ? styles.shineOnce : ""
                } text-[length:min(15vw,11svh,6.5rem)] leading-none tracking-tight beside:text-[length:min(7.2vw,16svh,8.5rem)]`}
                data-testid="landing-hero-name"
              >
                Janardan Pethani
              </span>
            </TextHighlight>
          </motion.h1>
          <p className="mt-3">
            <span
              className="text-[length:clamp(1.25rem,1.9vw,2rem)] font-medium leading-snug"
              data-testid="landing-hero-role"
            >
              Full Stack Developer.
            </span>
          </p>
          <p className="fluid mt-3 max-w-[30em] text-pretty text-[length:clamp(1rem,1.25vw,1.375rem)] leading-relaxed text-muted-foreground">
            I build scalable, efficient web applications, and I&apos;m
            passionate about web and 2D/3D animation.
          </p>
          <div
            className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 beside:justify-start"
            data-testid="landing-hero-socials"
          >
            <Button asChild className="h-11 gap-2 px-4">
              <LinkTransition href="/experience">
                My experience
                <ArrowRight className="size-4" aria-hidden="true" />
              </LinkTransition>
            </Button>
            <div className="flex gap-x-4">
              {SOCIALS.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  data-testid={social.testId}
                >
                  {social.label}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </motion.div>
      </section>
    </MotionConfig>
  );
}

export default LandingHero;
LandingHero.displayName = "LandingHero";
