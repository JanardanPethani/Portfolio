// Home page: introduction, work, photos and writing.
import HomePhotos from "@/components/Home/HomePhotos";
import HomeWork from "@/components/Home/HomeWork";
import HomeWriting from "@/components/Home/HomeWriting";
import LandingHero from "@/components/LandingHero";

export default function Home() {
  return (
    <>
      <LandingHero />
      <HomeWork />
      <HomePhotos />
      <HomeWriting />
    </>
  );
}
