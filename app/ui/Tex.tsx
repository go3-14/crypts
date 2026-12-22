import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

export interface TexProps {
  // A trace formula built from letters, numbers and TeX commands. Never raw user text.
  math: string;
  displayMode?: boolean;
}

// KaTeX output is inserted as HTML. trust is off, so no \href or \htmlId reaches the page,
// and throwOnError is off, so a bad formula shows as text instead of breaking the step.
export function Tex({ math, displayMode = false }: TexProps) {
  const html = useMemo(
    () =>
      katex.renderToString(math, {
        displayMode,
        throwOnError: false,
        trust: false,
      }),
    [math, displayMode],
  );
  return <div className="tex" dangerouslySetInnerHTML={{ __html: html }} />;
}
