import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

// Literal colours a formula may use to mark a role. KaTeX writes each one as an inline style, which
// this component replaces with the role class, so the page carries no inline styles and the role
// colour follows the theme. KaTeX does not accept CSS variables as colours, hence the sentinels.
export const ROLE_TEX_COLOURS = {
  plain: "#000001",
  key: "#000002",
  cipher: "#000003",
  state: "#000004",
} as const;

const ROLE_CLASSES: Readonly<Record<string, string>> = {
  "#000001": "role-plain-text",
  "#000002": "role-key-text",
  "#000003": "role-cipher-text",
  "#000004": "role-state-text",
};

// Moves each sentinel colour from the inline style into the role class. The KaTeX markup is trusted
// output built from our own formulas.
function withRoleClasses(html: string): string {
  let out = html;
  for (const [colour, className] of Object.entries(ROLE_CLASSES)) {
    const style = `style="color:${colour};"`;
    out = out.replace(
      new RegExp(`class="([^"]*)" ${style}`, "g"),
      `class="$1 ${className}"`,
    );
    out = out.split(`<span ${style}>`).join(`<span class="${className}">`);
  }
  return out;
}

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
      withRoleClasses(
        katex.renderToString(math, {
          displayMode,
          throwOnError: false,
          trust: false,
        }),
      ),
    [math, displayMode],
  );
  return <div className="tex" dangerouslySetInnerHTML={{ __html: html }} />;
}
