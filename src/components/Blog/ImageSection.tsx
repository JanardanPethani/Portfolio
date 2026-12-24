// Article picture with its caption.
import React from "react";
import Image from "next/image";

interface ImageSectionProps {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const ImageSection = ({ src, alt, width, height }: ImageSectionProps) => (
  <figure className="my-8">
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes="(min-width: 768px) 44rem, 100vw"
      className="h-auto w-full rounded-lg border border-border"
    />
    {/* The caption repeats the description, so screen readers hear it once */}
    <figcaption className="mt-3 text-sm text-muted-foreground" aria-hidden="true">
      {alt}
    </figcaption>
  </figure>
);

export default ImageSection;
