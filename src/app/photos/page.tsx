// Photo wall page.
import type { Metadata } from "next";
import PhotoWall from "@/components/PhotoWall/PhotoWall";

// Search and sharing details for this page.
export const metadata: Metadata = {
  title: "Photos | Janardan Pethani",
  description:
    "Viewpoints: photos by Janardan Pethani from Goa, Udaipur, Diu, Surat and beyond, on an interactive 3D wall.",
};

export default function Photos() {
  return <PhotoWall />;
}
