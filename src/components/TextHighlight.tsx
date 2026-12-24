// Brush stroke drawn behind its children, sized to them.
"use client";
import "@/lib/rive-runtime";
import {
  Alignment,
  Fit,
  Layout,
  useRive,
  useStateMachineInput,
} from "@rive-app/react-canvas";
import { useTheme } from "next-themes";
import { useEffect } from "react";

export default function TextHighlight({
  children,
}: {
  children: React.ReactNode;
}) {
  const { resolvedTheme } = useTheme();
  const { rive, RiveComponent } = useRive({
    src: "/highlight_animation.riv",
    stateMachines: "RootMachine",
    autoplay: false,
    layout: new Layout({
      fit: Fit.Fill,
      alignment: Alignment.Center,
    }),
  });

  const isRendered = useStateMachineInput(rive, "RootMachine", "isRendered");

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (isRendered) {
      // eslint-disable-next-line
      (isRendered as any).value = true;

      timeout = setTimeout(() => {
        rive?.play();
      }, 1000);
    }

    return () => {
      clearTimeout(timeout);
    };
  }, [isRendered, rive]);

  useEffect(() => {
    if (!rive) return;
    if (resolvedTheme === "dark") {
      // @ts-expect-error - Rive canvas is not typed
      const canvas = rive.canvas as HTMLCanvasElement;
      // eslint-disable-next-line
      canvas.style.filter = "invert(1)";
    } else {
      // @ts-expect-error - Rive canvas is not typed
      const canvas = rive.canvas as HTMLCanvasElement;
      canvas.style.filter = "none";
    }
  }, [resolvedTheme, rive]);

  return (
    <span className="relative inline-block w-min">
      {children}

      {/* The stroke, slightly larger than the text */}
      <span
        className="absolute left-1/2 top-1/2 -z-10 block h-[104%] w-[124%] -translate-x-1/2 -translate-y-1/2"
        aria-hidden="true"
      >
        <RiveComponent className="w-full h-full opacity-15" />
      </span>
    </span>
  );
}
