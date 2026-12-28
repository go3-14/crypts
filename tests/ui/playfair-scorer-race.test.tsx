import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { SquareSearchPanel } from "../../app/algorithms/playfair/ui/breaks/SquareSearchPanel";
import { PLAYFAIR_PRACTICE } from "../../app/algorithms/playfair/practice";

// B-04: the table load is held open by the test, so the scorer can change while a Run is still starting.
// The stale run must start nothing, and Run must be enabled again.
let resolveTable: ((value: unknown) => void) | null = null;

vi.mock(
  "../../app/algorithms/playfair/attacks/quadgramTable",
  async (importOriginal) => {
    const original =
      await importOriginal<
        typeof import("../../app/algorithms/playfair/attacks/quadgramTable")
      >();
    return {
      ...original,
      loadPlayfairTable: () =>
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

function button(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  if (found === undefined) throw new Error(`no button ${label}`);
  return found;
}

function toggle(label: string): HTMLElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  if (found === undefined) throw new Error(`no toggle ${label}`);
  return found;
}

describe("a scorer change while the table loads", () => {
  test("the stale run starts nothing and Run is enabled again", async () => {
    await render(
      <SquareSearchPanel
        ciphertext={PLAYFAIR_PRACTICE.ciphertext}
        practiceKeyword="BRIGHTEN"
      />,
    );
    await vi.waitFor(() => expect(resolveTable).not.toBeNull());
    button("Run the square search").click();
    await vi.waitFor(() => {
      expect(button("Run the square search").disabled).toBe(true);
    });
    toggle("Letter pairs only").click();
    await vi.waitFor(() => {
      expect(toggle("Letter pairs only").getAttribute("aria-pressed")).toBe(
        "true",
      );
    });
    resolveTable?.({ binary: new Uint8Array(0), meta: {} });
    await new Promise((done) => setTimeout(done, 50));
    expect(posted).toEqual([]);
    expect(button("Run the square search").disabled).toBe(false);
  });
});
