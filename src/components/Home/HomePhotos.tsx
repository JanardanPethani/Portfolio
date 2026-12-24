// A few photos clipped to a string of fairy lights: a taste of the photo wall, and the way in. A morning
// sky like the wall in light mode, lights in the dark in dark mode.
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { handwriting } from "@/lib/fonts";
import { photoNote, photos, photoSrc } from "@/lib/photos-data";
import { cn } from "@/lib/utils";
import LinkTransition from "../LinkTransition";
import styles from "./HomePhotos.module.css";

// Photos on the string with how far each one tilts, in degrees. Narrow screens show the first few.
const HUNG = [
  { id: "sea-swimmer", tilt: -2.2 },
  { id: "diu-tower", tilt: 1.6 },
  { id: "udaipur-sunset", tilt: -1.2 },
  { id: "mount-abu-hills", tilt: 2.4 },
  { id: "painted-waves", tilt: -1.8 },
  { id: "water-lily", tilt: 1.4 },
];

// Bulbs along one stretch of string, as shares of its width, leaving the middle to the clip. The
// string hangs as a parabola.
const BULBS = [0, 1 / 6, 2 / 6, 4 / 6, 5 / 6];
const sag = (x: number) => 4 * x * (1 - x);

export default function HomePhotos() {
  return (
    <section
      aria-labelledby="photos-title"
      className="mx-[calc(50%-50vw)] overflow-hidden bg-linear-to-b from-lake-high via-lake-sky to-lake-mist py-14 text-lake-ink sm:py-20 dark:bg-[#0b0a09] dark:bg-none dark:text-stone-100"
    >
      <LinkTransition
        href="/photos"
        className="group block focus-visible:outline-2 focus-visible:-outline-offset-8 focus-visible:outline-current"
      >
        {/* The string runs past both edges of the screen */}
        <ul className="-mx-[6vw] flex" aria-hidden="true">
          {HUNG.map(({ id, tilt }, i) => {
            const photo = photos.find((item) => item.id === id)!;
            return (
              <li
                key={id}
                className={cn(
                  "relative min-w-0 flex-1",
                  i === 3 && "hidden sm:block",
                  i > 3 && "hidden lg:block"
                )}
              >
                {/* This photo's stretch of string and its bulbs */}
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={styles.wire}>
                  <path d="M0 0 Q50 200 100 0" vectorEffect="non-scaling-stroke" />
                </svg>
                {BULBS.map((x) => (
                  <span
                    key={x}
                    className={styles.bulb}
                    style={{ left: `${x * 100}%`, top: `calc(var(--sag) * ${sag(x)})` }}
                  />
                ))}
                {/* Print and its clip */}
                <div className={styles.print} style={{ rotate: `${tilt}deg` }}>
                  <span className={styles.clip} />
                  <Image
                    src={photoSrc(photo)}
                    alt=""
                    width={photo.width}
                    height={photo.height}
                    unoptimized
                    className="aspect-[4/5] w-full object-cover"
                    style={{ backgroundColor: photo.color }}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        {/* The note from the wall's lake, and where the link goes */}
        <div className="mx-auto mt-12 flex max-w-6xl flex-wrap items-end justify-between gap-x-8 gap-y-6 px-4 sm:mt-16 sm:px-6">
          <h2
            id="photos-title"
            className={cn(
              handwriting.className,
              "fluid text-[length:clamp(2rem,5vw,3.75rem)] font-normal leading-tight dark:text-[#ffe3bd] dark:[text-shadow:0_0_24px_rgb(255_150_60/0.45)]"
            )}
          >
            {photoNote.map((line) => (
              <span key={line} className="block">
                {line}{" "}
              </span>
            ))}
          </h2>
          <span className="inline-flex min-h-11 items-center gap-2 text-sm font-medium underline-offset-4 group-hover:underline">
            See my photo wall
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </span>
        </div>
      </LinkTransition>
    </section>
  );
}
