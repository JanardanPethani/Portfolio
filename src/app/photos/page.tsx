// Photo wall page.
import type { Metadata } from "next";
import { SHORE_SRC, SKY_SRC } from "@/components/PhotoWall/landscape";
import PhotoWall from "@/components/PhotoWall/PhotoWall";

// Search and sharing details for this page.
export const metadata: Metadata = {
  title: "Photos | Janardan Pethani",
  description:
    "Viewpoints: photos by Janardan Pethani from Goa, Udaipur, Diu, Surat and beyond, on an interactive 3D wall.",
};

export default function Photos() {
  return (
    <>
      {/* Fetch the lake before the 3D code asks for it. Reduced motion shows the grid, which has no lake. */}
      {[SKY_SRC, SHORE_SRC].map((src) => (
        <link
          key={src}
          rel="preload"
          as="fetch"
          href={src}
          crossOrigin="anonymous"
          media="(prefers-reduced-motion: no-preference)"
        />
      ))}
      <PhotoWall />
    </>
  );
}
