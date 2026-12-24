// Page frame shared by the whole site: fonts, theme, header and footer.
import type { Metadata } from "next";
import { Inter as FontSans, Akshar as FontAkshar } from "next/font/google";
// import { GoogleTagManager } from "@next/third-parties/google";

import "./globals.css";
import { cn } from "@/lib/utils";
import NavBar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import { SITE_URL } from "@/lib/site";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";

const fontSans = FontSans({ subsets: ["latin"], variable: "--font-sans" });
const fontAkshar = FontAkshar({
  subsets: ["devanagari"],
  variable: "--font-akshar",
});

// Search and sharing details used where a page sets none of its own.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Janardan Pethani",
  description:
    "Full stack developer building scalable, efficient web applications, with a passion for web and 2D/3D animation.",
  keywords: [
    "Full Stack developer",
    "ReactJs",
    "NextJs",
    "AWS",
    "NodeJS",
    "Software Developer",
    "Web Developer",
    "2D/3D Animations",
    "Web Animations",
    "Web Development",
    "Web Design",
    "Web Development",
    "ExpressJs",
    "Surat Developer",
  ],
  openGraph: {
    title: "Janardan Pethani",
    description:
      "Full stack developer building scalable, efficient web applications, with a passion for web and 2D/3D animation.",
    url: "/",
    type: "website",
    images: [
      {
        url: "https://res.cloudinary.com/diqi8yegg/image/upload/Profile_nyn3fc.jpg",
        width: 800,
        height: 600,
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "relative flex min-h-svh flex-col bg-background font-sans antialiased",
          fontSans.variable,
          fontAkshar.variable
        )}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          storageKey="portfolio-theme"
        >
          <TooltipProvider>
            {/* Lets keyboard visitors jump past the menu */}
            <a
              href="#main"
              className="sr-only z-50 rounded-md bg-primary text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:px-4 focus:py-3"
            >
              Skip to content
            </a>
            <NavBar />
            <main id="main" tabIndex={-1} className="flex-1 outline-none">
              {children}
            </main>
            <SiteFooter />
          </TooltipProvider>
        </ThemeProvider>
      </body>
      {/* <GoogleTagManager
        gtmId={process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID!}
      /> */}
    </html>
  );
}
