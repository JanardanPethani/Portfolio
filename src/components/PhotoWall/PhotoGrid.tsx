// Plain photo grid: used without WebGL, with reduced motion, or when the visitor picks it.
import Image from "next/image";
import { photos, photoSrc } from "@/lib/photos-data";

export default function PhotoGrid() {
  return (
    <ul className="columns-2 gap-3 md:columns-3 md:gap-5 xl:columns-4">
      {photos.map((photo, i) => (
        <li key={photo.id} className="mb-6 break-inside-avoid">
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
            <span className="mt-2 block text-sm text-stone-300 group-hover:text-white">
              {photo.place ?? "Untitled"}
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
