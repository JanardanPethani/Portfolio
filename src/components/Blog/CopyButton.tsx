// Copies text and says whether it worked. Used for code samples and article links.
"use client";
import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  // What to copy; the page's address when left out.
  text?: string;
  label: string;
  className?: string;
}

export default function CopyButton({ text, label, className }: CopyButtonProps) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  // Puts the label back after a moment.
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  // Copies, and reports a browser that refuses.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text ?? window.location.href);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };

  const message = result === "copied" ? "Copied" : result === "failed" ? "Couldn\u2019t copy" : "";
  const Icon = result === "copied" ? Check : Copy;

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring",
          className
        )}
      >
        <Icon className="size-4" aria-hidden="true" />
        {message || label}
      </button>
      {/* Read out by screen readers. Outside the button, which would otherwise lose its name. */}
      <span role="status" className="sr-only">
        {message}
      </span>
    </>
  );
}
