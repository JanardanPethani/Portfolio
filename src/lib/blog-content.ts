// Helpers that read or tidy an article's content on the server.
import { Children, isValidElement, type ReactNode } from "react";
import TitleSection from "@/components/Blog/TitleSection";

// Plain text of a piece of content.
export function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

// Address of a heading within its page, such as "core-technologies".
export const headingId = (children: ReactNode) =>
  textOf(children)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// The article's main headings, in order.
export function outline(content: ReactNode): { id: string; title: string }[] {
  return Children.toArray(content).flatMap((node) => {
    if (!isValidElement<{ children?: ReactNode }>(node)) return [];
    if (node.type === TitleSection) {
      return [{ id: headingId(node.props.children), title: textOf(node.props.children).trim() }];
    }
    return outline(node.props.children);
  });
}

// Removes the indentation that code picks up from sitting inside an article file. The first line
// follows the opening quote, so it is not measured.
export function dedent(code: string) {
  const lines = code.replace(/\t/g, "  ").split("\n");
  const indents = lines
    .slice(1)
    .filter((line) => line.trim())
    .map((line) => line.search(/\S/));
  const extra = indents.length > 0 ? Math.min(...indents) : 0;
  return lines
    .map((line, i) => (i === 0 ? line.trimStart() : line.slice(extra)))
    .join("\n")
    .trim();
}
