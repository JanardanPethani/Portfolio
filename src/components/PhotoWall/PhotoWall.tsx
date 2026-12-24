// Photo page shell: chooses between the 3D wall and the grid, and renders all text and controls.
"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Box, LayoutGrid, X } from "lucide-react";
import { photoNote, photos, photoTitle } from "@/lib/photos-data";
import { handwriting } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import PhotoGrid from "./PhotoGrid";
import type { PhotoWallScene } from "./scene";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

// Tests once whether this browser can create a WebGL 2 context.
let webglSupport: boolean | undefined;
function hasWebGL() {
  if (webglSupport === undefined) {
    try {
      const context = document.createElement("canvas").getContext("webgl2");
      webglSupport = Boolean(context);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

// Default view for this device; re-evaluated if the motion preference changes.
type View = "wall" | "grid";
const subscribe = (notify: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const defaultView = (): View =>
  hasWebGL() && !window.matchMedia(REDUCED_MOTION).matches ? "wall" : "grid";

// Shared look of the small round and pill buttons.
const buttonStyle =
  "inline-flex items-center justify-center gap-2 rounded-full border border-lake-ink/30 bg-white/75 text-sm text-lake-ink transition-colors hover:border-lake-ink/60 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lake-ink";

export default function PhotoWall() {
  const automatic = useSyncExternalStore(subscribe, defaultView, () => null);
  const [chosen, setChosen] = useState<View | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [explored, setExplored] = useState(false);
  // The photo that Tab stops at; the arrow keys move it, so the list takes a single tab stop.
  const [tabStop, setTabStop] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<PhotoWallScene | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const view = failed ? "grid" : (chosen ?? automatic);
  const shown = active === null ? null : photos[active];
  const label = active === null && hovered !== null ? photos[hovered] : null;

  // Opens a photo and remembers which control to give focus back to.
  const open = useCallback((photo: number | null) => {
    if (photo !== null && document.activeElement instanceof HTMLElement)
      returnFocus.current ??= document.activeElement;
    setActive(photo);
  }, []);

  // Moves to the next or previous photo while one is open.
  const step = useCallback((direction: 1 | -1) => {
    setActive((current) =>
      current === null ? null : (current + direction + photos.length) % photos.length
    );
  }, []);

  // Loads Three.js only when the wall is shown, and tears it down on leaving.
  useEffect(() => {
    if (view !== "wall") return;
    let cancelled = false;
    import("./scene")
      .then(({ createPhotoWall }) => {
        if (cancelled || !canvasRef.current) return;
        sceneRef.current = createPhotoWall(canvasRef.current, {
          photos,
          note: photoNote,
          noteFont: handwriting.style.fontFamily,
          onHover: setHovered,
          onPick: open,
          onSwipe: step,
          onMove: () => setExplored(true),
          onLost: () => setFailed(true),
        });
      })
      .catch((error) => {
        console.error("Photo wall could not start, showing the grid instead", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [view, open, step]);

  // Keeps the scene in step with the open photo.
  useEffect(() => {
    sceneRef.current?.open(active);
  }, [active]);

  // Moves focus into the details panel on opening and back to where it was on closing.
  const isOpen = active !== null;
  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      returnFocus.current?.focus({ preventScroll: true });
      returnFocus.current = null;
    };
  }, [isOpen]);

  // Arrow keys turn the wall or change photo; Escape closes.
  useEffect(() => {
    if (view !== "wall") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape") setActive(null);
      const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!direction) return;
      event.preventDefault();
      if (active !== null) step(direction);
      else sceneRef.current?.turn(direction);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [view, active, step]);

  // Moves keyboard focus between photos.
  const onListKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const last = photos.length - 1;
    const next = {
      ArrowRight: tabStop === last ? 0 : tabStop + 1,
      ArrowLeft: tabStop === 0 ? last : tabStop - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    // Focusing the photo turns the wall, so the page-wide arrow keys must not turn it as well.
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.querySelectorAll("button")[next].focus();
  };

  // Switches view and closes anything open.
  const switchView = () => {
    setActive(null);
    setHovered(null);
    setChosen(view === "wall" ? "grid" : "wall");
  };

  return (
    <section
      aria-labelledby="photos-title"
      className="scheme-light fixed inset-0 overflow-hidden bg-linear-to-b from-lake-high via-lake-sky to-lake-mist text-lake-ink"
    >
      {/* 3D wall */}
      {view === "wall" && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-testid="photo-wall-canvas"
          className="absolute inset-0 h-full w-full touch-none cursor-grab select-none"
        />
      )}

      {/* Pale sky behind the menu, so it stays readable over any photo */}
      {view === "wall" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[min(6rem,19svh)] bg-linear-to-b from-lake-sky/95 via-lake-sky/80 via-45% to-transparent"
        />
      )}

      {/* Grid fallback, scrolling below the menu */}
      {view === "grid" && (
        <div className="absolute inset-x-0 bottom-0 top-14 overflow-y-auto px-4 pb-24 pt-6 md:px-10">
          <h1 id="photos-title" className="text-4xl font-semibold tracking-tight">
            Viewpoints
          </h1>
          <p className={cn(handwriting.className, "fluid mb-7 mt-2 text-3xl leading-tight")}>
            {photoNote.join(" ")}
          </p>
          <PhotoGrid />
        </div>
      )}

      {/* Keyboard and screen reader access to every photo on the wall */}
      {view === "wall" && (
        <ul
          className="sr-only"
          aria-label="Photos, use the arrow keys to move between them"
          inert={active !== null}
          onKeyDown={onListKeyDown}
        >
          {photos.map((photo, i) => (
            <li key={photo.id}>
              <button
                type="button"
                tabIndex={i === tabStop ? 0 : -1}
                onFocus={(e) => {
                  setTabStop(i);
                  if (e.currentTarget.matches(":focus-visible")) sceneRef.current?.focus(i);
                }}
                onBlur={() => sceneRef.current?.focus(null)}
                onClick={() => open(i)}
              >
                {photo.alt}
                {photo.place && `, ${photo.place}`}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Title and first-use hint */}
      {view !== "grid" && (
        <div
          className={cn(
            // Light text on the dark water of the wall
            "pointer-events-none absolute bottom-6 left-5 isolate transition-opacity duration-500 md:bottom-10 md:left-10",
            view === "wall" &&
              "text-white [text-shadow:0_1px_3px_rgb(4_24_26/0.45)] before:absolute before:-inset-x-8 before:-inset-y-5 before:-z-10 before:rounded-full before:bg-lake-ink/55 before:blur-2xl",
            shown && "opacity-0"
          )}
        >
          <h1 id="photos-title" className="text-4xl font-semibold tracking-tight md:text-6xl">
            Viewpoints
          </h1>
          {/* Written on the water of the 3D wall */}
          <p className="sr-only">{photoNote.join(" ")}</p>
          <p
            className={cn(
              // Small, short screens need this space for the note on the water
              "mt-2 text-sm transition-opacity duration-700 max-md:[@media(max-height:700px)]:hidden",
              explored && "opacity-0"
            )}
          >
            <span className="pointer-coarse:hidden">Drag, scroll or use the arrow keys</span>
            <span className="hidden pointer-coarse:inline">Swipe to look around, tap to open</span>
          </p>
        </div>
      )}

      {/* Place name of the hovered or focused photo */}
      {label && (
        <p
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-10 mx-auto hidden w-fit rounded-full bg-white/85 px-4 py-1.5 text-sm md:block"
        >
          {photoTitle(label)}
        </p>
      )}

      {/* Details of the open photo, on a patch of mist */}
      {shown && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-label={photoTitle(shown)}
          className="absolute inset-x-5 bottom-5 isolate outline-none before:absolute before:-inset-6 before:-z-10 before:rounded-[3rem] before:bg-white/80 before:blur-2xl beside:bottom-auto beside:left-auto beside:right-[5vw] beside:top-1/2 beside:w-[26vw] beside:-translate-y-1/2"
        >
          <div key={shown.id} className="animate-fade-in-right">
            <h2 className="text-2xl font-semibold leading-tight tracking-tight lg:text-4xl">
              {photoTitle(shown)}
            </h2>
            <p className="mt-2 text-sm lg:mt-4">{shown.alt}</p>
            <p className="mt-1 text-sm">
              {/* Without a place, the date is already the heading */}
              {shown.place && `Posted ${shown.posted} · `}
              <a
                href={shown.link}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:decoration-2"
              >
                View on Instagram
              </a>
            </p>
          </div>
          <div className="mt-4 flex gap-2 lg:mt-8">
            <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className={cn(buttonStyle, "size-11")}>
              <ArrowLeft className="size-4" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next photo" className={cn(buttonStyle, "size-11")}>
              <ArrowRight className="size-4" />
            </button>
            <button type="button" onClick={() => open(null)} className={cn(buttonStyle, "h-11 px-5")}>
              <X className="size-4" />
              Close
            </button>
          </div>
        </div>
      )}

      {/* Switch between wall and grid */}
      {view && !shown && !failed && (view === "wall" || hasWebGL()) && (
        <button
          type="button"
          onClick={switchView}
          className={cn(buttonStyle, "absolute bottom-6 right-5 h-11 px-4 md:bottom-10 md:right-10")}
        >
          {view === "wall" ? <LayoutGrid className="size-4" /> : <Box className="size-4" />}
          {view === "wall" ? "Grid view" : "3D wall"}
        </button>
      )}
    </section>
  );
}
