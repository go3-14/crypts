// The per-chain chi-squared panel of How it breaks (plan 04-27, UI-SPEC section 1 "Per-chain chi-squared"). It runs
// the registry job autokey/per-chain-chi in the shared runner for one primer length. The method is toy-only: its
// reliability note says how far it works, and it never reads the practice primer.
import { useId, useMemo, useState } from "react";
import { NumberField } from "@base-ui/react/number-field";
import { AttackRunner } from "../../../../ui/attacks/AttackRunner";
import { ReliabilityNote } from "../../../../ui/attacks/ReliabilityNote";
import { useAttack, type AttackState } from "../../../../workers/useAttack";
import {
  AUTOKEY_PRIMER_MAX,
  AUTOKEY_PRIMER_MIN,
} from "../../../../engine/autokey";
import { lettersOf } from "../../../../engine/vigenere";
import { reliabilityFor } from "../../reliability";
import type { PerChainRunResult } from "../../attacks/perChain";
import type { PerChainResult } from "../../attacks/perChain";
import {
  BAND_WORDS,
  BELOW_MEASURED_COPY,
  MIN_MEASURED_LETTERS,
  NO_RUN_BODY,
  NO_RUN_HEADING,
  RELIABILITY_LEAD,
} from "./shared";
import "./AutokeyBreaks.css";

const DEFAULT_LENGTH = 6;
const PER_CHAIN_BODY =
  "Each primer letter is found from one chain of letters, taken every k places, and each chain is scored alone. An error in an early letter carries into the later ones, so long primers fail.";

// The reliability sentence above Run (UI-SPEC), from the committed file only.
export function perChainReliabilityBody(
  length: number | null,
  letters: number,
): string {
  if (letters < MIN_MEASURED_LETTERS) return BELOW_MEASURED_COPY;
  if (length === null) return "Enter a primer length from 1 to 12.";
  const row = reliabilityFor("per-chain-chi", length, letters);
  if (
    row.status === "measured" &&
    row.successes !== null &&
    row.texts !== null
  ) {
    return `At ${letters} letters with a primer of ${length} letters, the primer was exact in ${row.successes} of ${row.texts} runs. This is ${BAND_WORDS[row.band]}.`;
  }
  return `Not measured for ${letters} letters with a primer of ${length} letters. The search runs anyway.`;
}

// The best three letters for each primer position with their chi-squared values, then the primer they give.
function ChainTable({ result }: { result: PerChainResult }) {
  return (
    <>
      <div className="ranked-table-wrap">
        <table
          className="ranked-table"
          aria-label="Best letters for each primer position"
        >
          <thead>
            <tr>
              <th scope="col">Position</th>
              <th scope="col">Best three letters, with chi-squared</th>
            </tr>
          </thead>
          <tbody>
            {result.candidates.map((options, position) => (
              <tr key={position}>
                <td data-label="Position">{position + 1}</td>
                <td
                  data-label="Best three letters, with chi-squared"
                  className="mono"
                >
                  {options
                    .map((option) =>
                      option.chi === null
                        ? `${option.letter} (no letters)`
                        : `${option.letter} ${option.chi.toFixed(1)}`,
                    )
                    .join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="autokey-breaks__result">
        The chains give the primer {result.primer}.
      </p>
    </>
  );
}

export interface PerChainPanelProps {
  readonly ciphertext: string;
}

export function PerChainPanel({ ciphertext }: PerChainPanelProps) {
  const lengthId = useId();
  const letters = useMemo(() => lettersOf(ciphertext).length, [ciphertext]);
  const { state, start, cancel } = useAttack();
  const [length, setLength] = useState<number | null>(DEFAULT_LENGTH);
  const lengthOk =
    length !== null &&
    Number.isInteger(length) &&
    length >= AUTOKEY_PRIMER_MIN &&
    length <= AUTOKEY_PRIMER_MAX;

  function renderResult(current: AttackState) {
    const run = current.result as PerChainRunResult | null;
    const result = run?.results[0];
    if (result === undefined) return null;
    return <ChainTable result={result} />;
  }

  return (
    <div id="demo-per-chain" className="autokey-breaks autokey-breaks--chain">
      <h3 className="autokey-breaks__heading">Per-chain chi-squared</h3>
      <p className="autokey-breaks__helper">{PER_CHAIN_BODY}</p>
      <div className="autokey-breaks__field">
        <label className="autokey-breaks__label" htmlFor={lengthId}>
          Primer length
        </label>
        <NumberField.Root
          id={lengthId}
          className="autokey-breaks__number"
          min={AUTOKEY_PRIMER_MIN}
          max={AUTOKEY_PRIMER_MAX}
          value={length}
          onValueChange={(value) => setLength(value)}
        >
          <NumberField.Decrement
            className="autokey-breaks__step"
            aria-label="Decrease the primer length"
          >
            −
          </NumberField.Decrement>
          <NumberField.Input className="autokey-breaks__input" />
          <NumberField.Increment
            className="autokey-breaks__step"
            aria-label="Increase the primer length"
          >
            +
          </NumberField.Increment>
        </NumberField.Root>
      </div>
      <ReliabilityNote
        lead={RELIABILITY_LEAD}
        body={perChainReliabilityBody(lengthOk ? length : null, letters)}
      />
      <AttackRunner
        title="Per-chain chi-squared"
        modes={[{ id: "chain", label: "Per-chain", controls: null }]}
        modeLabel="Method"
        selectedMode="chain"
        onModeChange={() => undefined}
        runnable={lengthOk && letters > 0}
        disabledReason={lengthOk ? null : "Enter a primer length from 1 to 12."}
        state={state}
        progressUnit="lengths"
        onRun={() => {
          if (!lengthOk || length === null) return;
          start("autokey/per-chain-chi", { ciphertext, lengths: [length] });
        }}
        onCancel={cancel}
        renderResult={renderResult}
        resultCount={null}
        copy={{
          runLabel: "Run the per-chain test",
          progressLabel: "Scoring the chains",
          emptyHeading: NO_RUN_HEADING,
          emptyBody: NO_RUN_BODY,
        }}
      />
    </div>
  );
}
