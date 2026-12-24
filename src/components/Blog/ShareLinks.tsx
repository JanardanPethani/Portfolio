// Ways to pass an article on, shown at its end.
import CopyButton from "./CopyButton";

interface ShareLinksProps {
  title: string;
  url: string;
}

const linkStyle =
  "inline-flex min-h-11 items-center rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring";

export default function ShareLinks({ title, url }: ShareLinksProps) {
  const link = encodeURIComponent(url);
  const services = [
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${link}`,
    },
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?url=${link}&text=${encodeURIComponent(title)}`,
    },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
    },
  ];

  return (
    <div className="mt-14 flex flex-wrap items-center gap-x-6 border-t border-border pt-4 text-sm">
      <h2 className="fluid text-sm font-normal text-muted-foreground">Share this article</h2>
      <CopyButton label="Copy link" className="min-h-11" />
      {services.map((service) => (
        <a
          key={service.label}
          href={service.href}
          target="_blank"
          rel="noopener noreferrer"
          className={linkStyle}
        >
          <span className="sr-only">Share on </span>
          {service.label}
        </a>
      ))}
    </div>
  );
}
