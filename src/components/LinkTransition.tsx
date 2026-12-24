// Link that animates the page change where the browser supports it.
"use client";
import Link, { LinkProps } from "next/link";
import { useRouter } from "next/navigation";
import { MouseEvent } from "react";
import React from "react";

interface LinkTransitionProps {
  href: string;
  children: React.ReactNode;
  className?: string;
}

const LinkTransition: React.FC<
  LinkTransitionProps &
    LinkProps &
    Pick<React.AriaAttributes, "aria-current">
> = ({
  href,
  children,
  ...rest
}) => {
  const router = useRouter();
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!document.startViewTransition || e.metaKey || e.ctrlKey || e.shiftKey) {
      // No view transitions, or the visitor wants a new tab: keep the default behavior.
      return;
    } else {
      // browser supports view transition. Animate the transition.
      e.preventDefault();

      // Start the transition and navigate
      document.startViewTransition(() => {
        router.push(href as string);
      });
    }
  };

  return (
    <Link href={href} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
};

export default LinkTransition;
