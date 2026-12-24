// Plain photo grid: used without WebGL, with reduced motion, or when the visitor picks it.
import type { CSSProperties } from "react";
import Image from "next/image";
import { photos, photoSrc } from "@/lib/photos-data";

export default function PhotoGrid() {
  return (
    // Rows of equal height: each photo grows in proportion to its shape. The pseudo-element
    // keeps the last row from stretching.
    <ul className="flex flex-wrap gap-x-3 gap-y-6 [--row:9.5rem] after:grow-[99] md:gap-x-5 md:gap-y-8 md:[--row:17rem]">
      {photos.map((photo, i) => (
        <li
          key={photo.id}
          className="basis-[calc(var(--shape)*var(--row))] grow-(--shape)"
          style={{ "--shape": (photo.width / photo.height).toFixed(3) } as CSSProperties}
        >
          <a
            href={photo.link}
            target="_blank"
            rel="noopener noreferrer"
            className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <Image
              src={photoSrc(photo)}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              unoptimized
              loading={i < 4 ? "eager" : "lazy"}
              className="h-auto w-full rounded-sm"
              style={{ backgroundColor: photo.color }}
            />
            {/* The caption never widens its photo */}
            <span className="mt-2 block w-0 min-w-full text-sm text-stone-300 group-hover:text-white">
              {photo.place}
              <span className="block text-stone-400">
                Posted {photo.posted}
                <span className="sr-only">, opens on Instagram</span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
