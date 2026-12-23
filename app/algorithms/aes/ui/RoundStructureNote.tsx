import { Collapsible } from "@base-ui/react/collapsible";
import { ROUND_STRUCTURE_NOTE } from "../copy";
import "./aes.css";

export interface RoundStructureNoteProps {
  // The number of rounds for the key size: 10, 12 or 14.
  nr: number;
}

// The round structure note for the Overview. Closed by default.
export function RoundStructureNote({ nr }: RoundStructureNoteProps) {
  return (
    <Collapsible.Root className="aes-note">
      <Collapsible.Trigger className="aes-note__trigger">
        {ROUND_STRUCTURE_NOTE.title}
      </Collapsible.Trigger>
      <Collapsible.Panel className="aes-note__panel">
        <p>{ROUND_STRUCTURE_NOTE.body(nr)}</p>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
