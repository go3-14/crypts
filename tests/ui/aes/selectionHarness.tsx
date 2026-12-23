import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { buildAesEncryptTrace } from "../../../app/algorithms/aes/trace";
import { ByteSelectionProvider } from "../../../app/algorithms/aes/ui/byteSelection";
import { CipherVisuals } from "../../../app/algorithms/aes/ui/CipherVisuals";
import { DependencyCard } from "../../../app/algorithms/aes/ui/DependencyCard";
import { PlayerProvider } from "../../../app/ui/player/PlayerProvider";
import type { AesGranularity } from "../../../app/algorithms/aes/trace";
import type { Trace } from "../../../app/trace/types";

// FIPS 197 Appendix B, the example the page opens with. Shared by the selection tests.
export const APPENDIX_B_KEY = Uint8Array.from(
  "2b7e151628aed2a6abf7158809cf4f3c".match(/../g) ?? [],
  (pair) => Number.parseInt(pair, 16),
);
export const APPENDIX_B_BLOCK = Uint8Array.from(
  "3243f6a8885a308d313198a2e0370734".match(/../g) ?? [],
  (pair) => Number.parseInt(pair, 16),
);

// The encrypt trace of the Appendix B example at one granularity.
export function traceAt(granularity: AesGranularity): Trace {
  return buildAesEncryptTrace({
    key: APPENDIX_B_KEY,
    block: APPENDIX_B_BLOCK,
    granularity,
  });
}

interface SelectionHarnessProps {
  trace: Trace;
  index: number;
  // The Show each byte toggle is inert here. The page tests cover the switch.
  granularity?: AesGranularity;
}

// The real visual column (CipherVisuals) and the real dependency card, inside one selection provider and
// one player store. The index is given, so each test chooses the step it checks.
export function SelectionHarness({
  trace,
  index,
  granularity = "byte",
}: SelectionHarnessProps) {
  return (
    <ByteSelectionProvider>
      <PlayerProvider lastIndex={trace.length - 1}>
        <CipherVisuals
          trace={trace}
          step={trace.at(index)}
          index={index}
          direction="encrypt"
          nr={10}
          granularity={granularity}
          operationSteps={41}
          byteSteps={trace.length}
          onGranularityChange={() => undefined}
          resume={null}
          onResumed={() => undefined}
          onOpenKeySchedule={() => undefined}
        />
        <DependencyCard trace={trace} index={index} />
      </PlayerProvider>
    </ByteSelectionProvider>
  );
}

// The flat index of a step, with a clear error when the id is missing (a wrong test id, not a product bug).
export function stepIndex(trace: Trace, id: string): number {
  const found = trace.find(id);
  if (found === -1) {
    throw new RangeError(`no step ${id} in the trace`);
  }
  return found;
}

// The After grid cell of a picture, by its byte index. The After side is the interactive grid.
export function afterCell(index: number): HTMLElement {
  const found = document.querySelector<HTMLElement>(
    `.ba-pair__side--after [data-index="${index}"]`,
  );
  if (found === null) {
    throw new Error(`no After cell ${index}`);
  }
  return found;
}
