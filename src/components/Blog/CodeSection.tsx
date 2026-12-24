// Code sample, coloured on the server. The colours are CSS (see globals.css), so they always match the theme.
/// <reference types="react-syntax-highlighter" />
import SyntaxHighlighter from "react-syntax-highlighter/dist/esm/prism";
import { dedent } from "@/lib/blog-content";
import CopyButton from "./CopyButton";

interface CodeSectionProps {
  language: string;
  code: string;
}

const CodeSection = ({ language, code }: CodeSectionProps) => {
  const source = dedent(code);
  return (
    <figure className="my-7 overflow-hidden rounded-lg border border-border bg-muted/60">
      {/* Language and copy button */}
      <figcaption className="flex items-center justify-between gap-4 border-b border-border px-4 text-sm text-muted-foreground">
        {language}
        <CopyButton text={source} label="Copy" className="min-h-10 hover:text-foreground" />
      </figcaption>
      {/* Long lines scroll sideways; the box takes focus so the keyboard can scroll it too */}
      <pre
        tabIndex={0}
        role="region"
        aria-label={`${language} code`}
        className="code overflow-x-auto p-4 text-[0.8125rem] leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:text-sm"
      >
        <SyntaxHighlighter language={language} useInlineStyles={false} PreTag="span" codeTagProps={{}}>
          {source}
        </SyntaxHighlighter>
      </pre>
    </figure>
  );
};

export default CodeSection;
