/// <reference types="vite/client" />
import type { LengthScore } from "../../../analysis/candidates";
import type { Repeat } from "../../../analysis/kasiski";
import { ColumnHistograms } from "./ColumnHistograms";
import { IocChart } from "./IocChart";
import { KasiskiTable } from "./KasiskiTable";
import "./leak.css";

export type LeakSectionProps = {
  // ASCII letters of the analysed text, already limited and debounced by the page.
  letters: string;
  repeats: readonly Repeat[];
  scores: readonly LengthScore[];
  suggested: number | null;
  top: number | null;
  // The initial column count for the histograms, normally the suggested length.
  keyLength: number;
  onUseKey: (key: string) => void;
  narrow?: boolean;
};

// The three visible leak parts and the statement of limits. The page renders the
// "What it leaks" heading, so this component does not.
export function LeakSection({
  letters,
  repeats,
  scores,
  suggested,
  top,
  keyLength,
  onUseKey,
  narrow = false,
}: LeakSectionProps) {
  return (
    <div className="leak-section">
      <p>
        The repeated sequences, the index of coincidence for each candidate key
        length, and the letter distribution in each key column.
      </p>
      <p>
        These charts give evidence, not proof, of the key length. The top score
        can be a multiple of the true length. Short texts give weak evidence. A
        flat distribution is not a proof of security.
      </p>

      <section className="leak-part">
        <h3 className="leak-part__heading">Repeated sequences (Kasiski)</h3>
        <KasiskiTable repeats={repeats} />
      </section>

      <section className="leak-part">
        <h3 className="leak-part__heading">
          Index of coincidence by key length
        </h3>
        <IocChart
          scores={scores}
          suggested={suggested}
          top={top}
          narrow={narrow}
        />
      </section>

      <section className="leak-part">
        <h3 className="leak-part__heading">
          Letter distributions per key column
        </h3>
        <ColumnHistograms
          letters={letters}
          keyLength={keyLength}
          onUseKey={onUseKey}
        />
      </section>

      <p>
        These charts show evidence of a repeating key. They do not prove the key
        length, and they show nothing about a key as long as the text, or about
        Autokey, where the key comes from the plaintext. A flat distribution
        does not mean the text is secure.
      </p>
    </div>
  );
}
