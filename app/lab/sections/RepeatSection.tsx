import { KasiskiTable } from "../../ui/analysis/KasiskiTable";
import type { LabModel } from "../model";

// Repeated sequences (lab section 5). The shared table shows the first 10 repeats with a Show all
// control. Its distances are evidence of a repeat, never a key length result.
export function RepeatSection({ model }: { model: LabModel }) {
  return (
    <div className="lab-repeats">
      <p className="label-muted">
        A repeated sequence of 3 or more letters is a clue to a repeating key.
        Its distances are often multiples of the key length. Some repeats are
        chance, so the distances are evidence, not a result.
      </p>
      <KasiskiTable
        repeats={model.repeats}
        caption="Repeated sequences in your text"
        emptyHeading="No repeats found"
        emptyBody="Repeated sequences of 3 or more letters are needed. Try a longer text."
        showAllLabel={(count) => `Show all ${count}`}
      />
    </div>
  );
}
