// Shown for addresses that do not exist.
import type { Metadata } from "next";
import InteractiveFace from "@/components/InteractiveFace";
import LinkTransition from "@/components/LinkTransition";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found | Janardan Pethani" };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-12 text-center sm:px-6">
      <InteractiveFace className="h-[min(34svh,20rem)]" />
      <h1 className="fluid mt-8 text-balance text-[length:clamp(2rem,6vw,4.5rem)] font-extrabold leading-none tracking-tight">
        Page not found
      </h1>
      <p className="fluid mt-4 text-pretty text-muted-foreground">
        The link may be old, or the address has a typo.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild className="h-11">
          <LinkTransition href="/">Go to the home page</LinkTransition>
        </Button>
        <Button asChild variant="outline" className="h-11">
          <LinkTransition href="/blog-list">Read the blog</LinkTransition>
        </Button>
      </div>
    </div>
  );
}
