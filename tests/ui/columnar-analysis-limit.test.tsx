import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { ColumnSearchPanel } from "../../app/algorithms/columnar-transposition/ui/breaks/ColumnSearchPanel";
import { ANALYSIS_CHAR_LIMIT } from "../../app/engine/limits";

// B-06: the search job never receives more than ANALYSIS_CHAR_LIMIT letters, even for a longer ciphertext.
vi.mock(
  "../../app/algorithms/columnar-transposition/ui/quadgramTable",
  async (importOriginal) => {
    const original =
      await importOriginal<
        typeof import("../../app/algorithms/columnar-transposition/ui/quadgramTable")
      >();
    return {
      ...original,
      loadColumnarTable: () =>
        Promise.resolve({ binary: new Uint8Array(0), meta: {} }),
    };
  },
);

const sent: { attack: string; params: { ciphertext: string } }[] = [];

class RecordingWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage(message: {
    type: string;
    attack: string;
    params: { ciphertext: string };
  }) {
    if (message.type === "start") sent.push(message);
  }
  terminate() {}
}

vi.stubGlobal("Worker", RecordingWorker);

afterEach(() => {
  sent.length = 0;
});

describe("the columnar search reads at most the analysis limit (B-06)", () => {
  test("a 4,100 letter ciphertext reaches the job as the first 4,000 letters", async () => {
    await render(
      <ColumnSearchPanel
        ciphertext={"ABCDEFGHIJ".repeat(410)}
        practiceKeyword={null}
      />,
    );
    const run = Array.from(document.querySelectorAll("button")).find(
      (button) =>
        button.textContent?.trim() === "Run the width and order search",
    );
    if (run === undefined) throw new Error("no Run button");
    run.click();
    await vi.waitFor(() => {
      expect(sent.length).toBe(1);
    });
    expect(ANALYSIS_CHAR_LIMIT).toBe(4000);
    expect(sent[0]?.params.ciphertext.length).toBe(ANALYSIS_CHAR_LIMIT);
    expect(sent[0]?.params.ciphertext).toBe(
      "ABCDEFGHIJ".repeat(410).slice(0, ANALYSIS_CHAR_LIMIT),
    );
  });
});
