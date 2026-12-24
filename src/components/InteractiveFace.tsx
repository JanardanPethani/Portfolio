// Animated portrait on the home page; its eyes follow the pointer.
"use client";
import React, { useEffect } from "react";
import { preload } from "react-dom";
import { useTheme } from "next-themes";
import {
  Alignment,
  Fit,
  Layout,
  useRive,
  useStateMachineInput,
} from "@rive-app/react-canvas";
import { riveWasmUrl } from "@/lib/rive-runtime";
import { cn } from "@/lib/utils";

const FACE_SRC = "/face.riv";

const InteractiveFace = ({ className = "" }: { className?: string }) => {
  const { resolvedTheme } = useTheme();

  // Fetch the engine and the drawing together, not one after the other.
  preload(riveWasmUrl, { as: "fetch", crossOrigin: "anonymous" });
  preload(FACE_SRC, { as: "fetch", crossOrigin: "anonymous" });

  // Contain keeps the whole head visible whatever shape the box is.
  const { rive, RiveComponent } = useRive({
    src: FACE_SRC,
    stateMachines: "State Machine 1",
    autoplay: true,
    layout: new Layout({
      fit: Fit.Contain,
      alignment: Alignment.Center,
    }),
  });

  // Switches the line colour with the theme.
  const isLight = useStateMachineInput(rive, "State Machine 1", "Light");
  useEffect(() => {
    if (!rive || !isLight) return;
    // Rive API requires direct mutation of state machine input values
    // eslint-disable-next-line react-hooks/immutability
    isLight.value = resolvedTheme === "dark";
  }, [isLight, resolvedTheme, rive]);

  return (
    <div className={cn("w-full h-72 overflow-visible", className)}>
      <RiveComponent className="w-full h-full" />
    </div>
  );
};

export default InteractiveFace;
