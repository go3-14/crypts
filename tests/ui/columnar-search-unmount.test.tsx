import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { ColumnSearchPanel } from "../../app/algorithms/columnar-transposition/ui/breaks/ColumnSearchPanel";

// B-15: the table load is held open by the test. The panel unmounts before the load ends, so the search must not start.
let resolveTable: ((value: unknown) => void) | null = null;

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
        new Promise((resolve) => {
          resolveTable = resolve;
        }),
    };
  },
);

const posted: string[] = [];

class SilentWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage(message: { type: string; attack: string }) {
    if (message.type === "start") posted.push(message.attack);
  }
  terminate() {}
}

vi.stubGlobal("Worker", SilentWorker);

afterEach(() => {
  posted.length = 0;
  resolveTable = null;
});

describe("the columnar search after an unmount (B-15)", () => {
  test("a table load that ends after unmount starts no search", async () => {
    const view = await render(
      <ColumnSearchPanel
        ciphertext="HELLOWORLDTHISISATESTTEXTFORTHEPANEL"
        practiceKeyword={null}
      />,
    );
    await vi.waitFor(() => expect(resolveTable).not.toBeNull());
    const run = Array.from(document.querySelectorAll("button")).find(
      (button) =>
        button.textContent?.trim() === "Run the width and order search",
    );
    if (run === undefined) throw new Error("no Run button");
    run.click();
    await new Promise((done) => setTimeout(done, 20));
    await view.unmount();
    resolveTable?.({ binary: new Uint8Array(0), meta: {} });
    await new Promise((done) => setTimeout(done, 50));
    expect(posted).toEqual([]);
  });
});
