import { useState, type ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import "../../ui/analysis/leak.css";

export { useNarrow } from "../../ui/useNarrow";

// Shared pieces for the lab sections: the phone check and the values disclosure that every chart
// uses as its text alternative (UI-SPEC accessibility, "Charts").

// A plain list of a chart's values, in a Collapsible. It is closed on desktop and open on phone
// (UI-SPEC), and the reader can change it either way. The content stays in the page, so the
// values are read without the graphic.
export function ValuesDisclosure({
  label,
  openLabel = label,
  narrow,
  children,
}: {
  label: string;
  // The button text while the values are open.
  openLabel?: string;
  narrow: boolean;
  children: ReactNode;
}) {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? narrow;
  return (
    <Collapsible.Root
      className="leak-collapsible"
      open={open}
      onOpenChange={(next) => setChosen(next)}
    >
      <Collapsible.Trigger className="leak-button">
        {open ? openLabel : label}
      </Collapsible.Trigger>
      <Collapsible.Panel keepMounted className="leak-collapsible__panel">
        {children}
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
