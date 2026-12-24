// Site header: name, page links and the theme switch.
"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";

import { navigationMenuTriggerStyle } from "./ui/navigation-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import LinkTransition from "./LinkTransition";

// Pages in the menu. `also` marks addresses that belong to the same section.
const MENUS = [
  { title: "Home", path: "/" },
  { title: "Experience", path: "/experience" },
  { title: "Blogs", path: "/blog-list", also: "/blog/" },
  { title: "Photos", path: "/photos" },
];

const NavBar = () => {
  const { setTheme, resolvedTheme } = useTheme();
  const path = usePathname();
  // The photo wall is a bright morning in both themes, so the menu follows and the theme toggle is hidden.
  const onPhotos = path === "/photos";

  return (
    <header
      className={cn(
        "relative z-10 mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto] items-center gap-2 px-2 pt-2 md:grid-cols-[1fr_auto_1fr] md:px-6",
        onPhotos && "grid-cols-1 justify-items-center text-lake-ink"
      )}
    >
      {/* Name, left out on the home page where it is the headline */}
      <div className="hidden justify-self-start md:block">
        {path !== "/" && (
          <LinkTransition
            href="/"
            className="inline-flex h-10 items-center rounded-sm font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-current"
          >
            Janardan Pethani
          </LinkTransition>
        )}
      </div>

      {/* Pages */}
      <nav aria-label="Main">
        <ul className="flex sm:gap-1">
          {MENUS.map((menu) => {
            const inSection = menu.also ? path.startsWith(menu.also) : false;
            const current = path === menu.path;
            return (
              <li key={menu.path}>
                <LinkTransition
                  href={menu.path}
                  aria-current={current ? "page" : inSection ? "true" : undefined}
                  className={cn(
                    navigationMenuTriggerStyle(),
                    "rounded-b-none border-b-2 border-transparent bg-transparent px-1.5 min-[360px]:px-2.5 sm:px-4 focus-visible:ring-2 focus-visible:ring-ring",
                    onPhotos &&
                      "text-lake-ink hover:bg-white/40 hover:text-lake-ink focus:bg-white/40 focus:text-lake-ink focus-visible:ring-lake-ink",
                    (current || inSection) && (onPhotos ? "border-lake-ink" : "border-primary")
                  )}
                >
                  {menu.title}
                </LinkTransition>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Theme switch. CSS picks the icon, so it is right before the page's scripts run. */}
      {!onPhotos && (
        <Button
          variant="outline"
          size="icon"
          className="justify-self-end"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          aria-label="Toggle theme"
        >
          <SunIcon className="hidden size-5 animate-theme-icon dark:block" aria-hidden="true" />
          <MoonIcon className="size-5 animate-theme-icon dark:hidden" aria-hidden="true" />
        </Button>
      )}
    </header>
  );
};

export default NavBar;
