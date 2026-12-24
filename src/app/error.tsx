// Shown when a page breaks while loading or running.
"use client";
import LinkTransition from "@/components/LinkTransition";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-6">
      <h1 className="fluid text-balance text-[length:clamp(2rem,6vw,4.5rem)] font-extrabold leading-none tracking-tight">
        This page didn&apos;t load
      </h1>
      <p className="fluid mt-4 text-pretty text-muted-foreground">
        Something went wrong while showing it. Trying again often helps.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button className="h-11" onClick={reset}>
          Try again
        </Button>
        <Button asChild variant="outline" className="h-11">
          <LinkTransition href="/">Go to the home page</LinkTransition>
        </Button>
      </div>
    </div>
  );
}
