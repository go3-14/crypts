import { afterEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { AesAttacks } from "../../../app/algorithms/aes/ui/AesAttacks";
import type {
  SquareResult,
  SquareByteCheck,
  SquareStage,
} from "../../../app/algorithms/aes/attacks/square";
import type { FromWorker, StartMessage } from "../../../app/workers/protocol";

const APPENDIX_B_KEY = "2b7e151628aed2a6abf7158809cf4f3c";
const APPENDIX_B_BLOCK = "3243f6a8885a308d313198a2e0370734";
const OTHER_KEY = "000102030405060708090a0b0c0d0e0f";

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return out;
}

const KEY = fromHex(APPENDIX_B_KEY);
const BLOCK = fromHex(APPENDIX_B_BLOCK);

// The stages of a scripted run. The counts are plausible, not measured: the scripted worker is used
// only where the test needs a result that does not depend on a run.
const SCRIPT_STAGES: SquareStage[] = [
  { id: "start", plaintexts: 0, candidates: new Array<number>(16).fill(256) },
  {
    id: "set-1",
    plaintexts: 256,
    candidates: [40, 30, 20, 10, 60, 50, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1],
  },
  {
    id: "set-2",
    plaintexts: 512,
    candidates: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2],
  },
  {
    id: "check",
    plaintexts: 513,
    candidates: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2],
  },
];

// One guess per byte for the worked lines. Scripted values, used only to fill the result shape.
const SCRIPT_CHECKS: SquareByteCheck[] = Array.from(
  { length: 16 },
  (_, byte) => ({
    byte,
    stays: { guess: byte * 17, sum: 0 },
    ruledOut: { guess: (byte + 1) % 256, sum: 0x7b },
    setOneKept: [byte * 17],
    setTwoKept: [byte * 17],
  }),
);

function scriptedResult(overrides: Partial<SquareResult> = {}): SquareResult {
  return {
    roundKey4: "00112233445566778899aabbccddeeff",
    cipherKey: APPENDIX_B_KEY,
    chosenPlaintexts: 513,
    matched: false,
    stages: SCRIPT_STAGES,
    setOneChecks: SCRIPT_CHECKS,
    elapsedMs: 12.4,
    ...overrides,
  };
}

// A worker that answers each start with the messages the script gives for that job, one task later.
// Messages arrive asynchronously, as they do from a real worker.
type Script = (jobId: number) => FromWorker[];
const created: ScriptedWorker[] = [];
let script: Script = () => [];

class ScriptedWorker {
  onmessage: ((event: MessageEvent<FromWorker>) => void) | null = null;
  onerror: (() => void) | null = null;
  terminated = false;
  posted: StartMessage[] = [];

  constructor() {
    created.push(this);
  }

  postMessage(message: StartMessage) {
    this.posted.push(message);
    for (const reply of script(message.jobId)) {
      setTimeout(() => {
        if (!this.terminated)
          this.onmessage?.({ data: reply } as MessageEvent<FromWorker>);
      }, 0);
    }
  }

  terminate() {
    this.terminated = true;
  }
}

function useScriptedWorker(next: Script) {
  created.length = 0;
  script = next;
  vi.stubGlobal("Worker", ScriptedWorker);
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("data-theme");
  created.length = 0;
  script = () => [];
});

function Attacks({
  keyBytes = KEY,
  keyHex = APPENDIX_B_KEY,
  keySize = 128 as const,
  onKeySizeChange = () => {},
  block = BLOCK,
}: {
  keyBytes?: Uint8Array;
  keyHex?: string;
  keySize?: 128 | 192 | 256;
  onKeySizeChange?: (size: 128 | 192 | 256) => void;
  block?: Uint8Array;
}) {
  return (
    <MemoryRouter>
      <AesAttacks
        keyBytes={keyBytes}
        keyHex={keyHex}
        keySize={keySize}
        plaintext={block}
        onKeySizeChange={onKeySizeChange}
      />
    </MemoryRouter>
  );
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

describe("How it breaks for AES: the map and the view switch", () => {
  test("the attack map has the three AES rows, with None known and the simulated demo", async () => {
    await render(<Attacks />);
    const rows = Array.from(
      document.querySelectorAll(".attack-map__table tbody tr"),
    );
    expect(rows.map((row) => row.querySelector("th")?.textContent)).toEqual([
      "Square attack, 4 rounds",
      "Full AES key recovery",
      "Table-lookup timing (cache)",
    ]);
    const full = rows[1];
    expect(full?.querySelector('td[data-label="Cause"]')?.textContent).toBe(
      "None known",
    );
    expect(
      full?.querySelector('td[data-label="Feasibility"]')?.textContent,
    ).toBe("No practical attack known");
    expect(rows[2]?.querySelector('td[data-label="Demo"]')?.textContent).toBe(
      "Simulated, below",
    );
  });

  test("the run view is the default, with its heading, note and empty state", async () => {
    await render(<Attacks />);
    await expect
      .element(
        page.getByRole("heading", {
          name: "Run the attack on the 4-round cut",
        }),
      )
      .toBeVisible();
    await expect
      .element(
        page.getByText(
          "The attack receives only plaintexts and ciphertexts from the 4-round cut, never the key. The page compares the result with your key afterwards.",
        ),
      )
      .toBeVisible();
    await expect
      .element(page.getByRole("heading", { name: "No attack run yet" }))
      .toBeVisible();
    expect(bodyText()).not.toContain("Bytes that sum to 00");
  });

  test("the sums view replaces the runner, and only one view is on screen", async () => {
    await render(<Attacks />);
    await page.getByRole("button", { name: "Why the sums balance" }).click();
    await expect
      .element(page.getByRole("heading", { name: "Why the sums balance" }))
      .toBeVisible();
    await expect
      .poll(() => bodyText())
      .toContain("Bytes that sum to 00: 16 of 16.");
    expect(bodyText()).not.toContain("Run the attack on the 4-round cut");
    await page.getByRole("button", { name: "Run the attack" }).click();
    await expect
      .element(
        page.getByRole("heading", {
          name: "Run the attack on the 4-round cut",
        }),
      )
      .toBeVisible();
    expect(bodyText()).not.toContain("Bytes that sum to 00");
  });

  test("the sums view names its rounds and shows the 00 count after each", async () => {
    await render(<Attacks />);
    await page.getByRole("button", { name: "Why the sums balance" }).click();
    for (const round of [1, 2, 3]) {
      await page.getByRole("button", { name: `After round ${round}` }).click();
      await expect
        .poll(() => bodyText())
        .toContain("Bytes that sum to 00: 16 of 16.");
    }
  });
});

describe("How it breaks for AES: the key size and the key", () => {
  test("a key size other than 128 disables Run, gives the reason, and offers the switch", async () => {
    const onKeySizeChange = vi.fn();
    await render(<Attacks keySize={192} onKeySizeChange={onKeySizeChange} />);
    await expect
      .element(
        page.getByText(
          "This demo needs an AES-128 key. Choose AES-128 to run it.",
        ),
      )
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Run attack" }))
      .toBeDisabled();
    await page.getByRole("button", { name: "Switch to AES-128" }).click();
    expect(onKeySizeChange).toHaveBeenCalledWith(128);
  });

  test("a key that is not 16 bytes disables Run with the key reason", async () => {
    await render(
      <Attacks keyBytes={new Uint8Array(8)} keyHex="0011223344556677" />,
    );
    await expect
      .poll(() => bodyText())
      .toContain("Fix the key to run the attack.");
    await expect
      .element(page.getByRole("button", { name: "Run attack" }))
      .toBeDisabled();
  });

  test("the page key is compared with the recovered key after a real run", async () => {
    // The real worker runs the 4-round cut of this key. The attack gets no key bytes, and the page
    // compares its recovered cipher key with its own key.
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .element(
        page.getByText(
          /^The attack used 513 chosen plaintexts and took (under 1 ms|\d+ ms) in this browser\.$/,
        ),
        { timeout: 20_000 },
      )
      .toBeVisible();
    await expect
      .poll(() => bodyText())
      .toContain("Recovered the cipher key. It matches the key you used.");
    await expect
      .element(page.getByRole("button", { name: "Run attack" }))
      .toBeEnabled();
  }, 30_000);
});

describe("How it breaks for AES: the run with a scripted worker", () => {
  test("the worker is created before Run is pressed (D-22)", async () => {
    useScriptedWorker(() => []);
    await render(<Attacks />);
    expect(created).toHaveLength(1);
    expect(created[0]?.posted).toHaveLength(0);
    await page.getByRole("button", { name: "Run attack" }).click();
    expect(created).toHaveLength(1);
    expect(created[0]?.posted).toHaveLength(1);
  });

  test("a run that is still going shows the progress and Cancel attack, and cancel gives the partial line", async () => {
    useScriptedWorker((jobId) => [
      {
        type: "progress",
        jobId,
        done: 137,
        total: 545,
        label: "Encrypting set 1 of 2: 137 of 256 plaintexts",
        snapshot: {
          candidates: new Array<number>(16).fill(256),
          plaintexts: 137,
        },
      },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .poll(() => bodyText())
      .toContain("Encrypting set 1 of 2: 137 of 256 plaintexts");
    await expect
      .element(page.getByRole("button", { name: "Cancel attack" }))
      .toBeVisible();
    await expect
      .element(
        page.getByRole("list", {
          name: "Values still possible for each byte of round key 4",
        }),
      )
      .toBeVisible();
    await page.getByRole("button", { name: "Cancel attack" }).click();
    await expect
      .poll(() => bodyText())
      .toContain("Cancelled during set 1 of 2. No key recovered yet.");
    expect(bodyText()).toContain(
      "Partial. Cancelled after 137 of 545 units of work.",
    );
    expect(bodyText()).not.toContain("Cancel attack");
  });

  test("a run cancelled at exactly 256 plaintexts says it was after set 1, not during it (W-6)", async () => {
    useScriptedWorker((jobId) => [
      {
        type: "progress",
        jobId,
        done: 256,
        total: 545,
        label: "Encrypting set 1 of 2: 256 of 256 plaintexts",
        snapshot: {
          candidates: new Array<number>(16).fill(256),
          plaintexts: 256,
        },
      },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .element(page.getByRole("button", { name: "Cancel attack" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Cancel attack" }).click();
    await expect
      .poll(() => bodyText())
      .toContain("Cancelled after set 1 of 2. No key recovered yet.");
    expect(bodyText()).not.toContain("Cancelled during set 1 of 2");
  });

  test("a finished run with a different cipher key says not matched, and shows the key as a candidate", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult({ cipherKey: OTHER_KEY }) },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .poll(() => bodyText())
      .toContain(
        "Not matched to the key you used. The key is shown as a candidate only.",
      );
    expect(bodyText()).not.toContain("Recovered the cipher key");
  });

  test("a finished run with an error says why no key was recovered", async () => {
    useScriptedWorker((jobId) => [
      {
        type: "done",
        jobId,
        result: scriptedResult({
          roundKey4: "",
          cipherKey: "",
          chosenPlaintexts: 512,
          error: "no guess survives both sets for some byte of round key 4",
          stages: SCRIPT_STAGES.slice(0, 3),
        }),
      },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .element(
        page.getByText(
          "No key recovered: no guess survives both sets for some byte of round key 4. Not matched to the key you used. The key is shown as a candidate only.",
        ),
      )
      .toBeVisible();
    await expect
      .poll(() => bodyText())
      .toContain("The attack used 512 chosen plaintexts and took");
  });

  test("a worker error shows the failure copy and keeps the input", async () => {
    useScriptedWorker((jobId) => [
      { type: "error", jobId, message: "the oracle must return 16 bytes" },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .element(
        page.getByText(
          "The attack stopped: the oracle must return 16 bytes. Your input is unchanged. Run it again.",
        ),
      )
      .toBeVisible();
  });

  test("the stages of a finished run step with Back and Next, with the counts from the run", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult() },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .element(
        page.getByRole("heading", {
          name: "Stages of the run, 1 of 4: Before any set",
        }),
      )
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Back" }))
      .toBeDisabled();
    await expect
      .poll(() => bodyText())
      .toContain(
        "Before any set, each byte of round key 4 could be any of the 256 values",
      );
    await page.getByRole("button", { name: "Next" }).click();
    await expect
      .element(
        page.getByRole("heading", {
          name: "Stages of the run, 2 of 4: After set 1",
        }),
      )
      .toBeVisible();
    await expect
      .poll(() => bodyText())
      .toContain("The counts are now between 1 and 60.");
    await page.getByRole("button", { name: "Next" }).click();
    await expect
      .element(
        page.getByRole("heading", {
          name: "Stages of the run, 3 of 4: After set 2",
        }),
      )
      .toBeVisible();
    await expect
      .poll(() => bodyText())
      .toContain("another 256 plaintexts with a different fixed part");
    await expect
      .poll(() => bodyText())
      .toContain("Chosen plaintexts sent so far: 512.");
    await page.getByRole("button", { name: "Next" }).click();
    await expect
      .element(
        page.getByRole("heading", {
          name: "Stages of the run, 4 of 4: The check block",
        }),
      )
      .toBeVisible();
    await expect
      .poll(() => bodyText())
      .toContain("The 4 combinations left are run through the key schedule");
    await expect
      .element(page.getByRole("button", { name: "Next" }))
      .toBeDisabled();
    await expect
      .element(
        page.getByRole("list", {
          name: "Values still possible for each byte of round key 4, the check block",
        }),
      )
      .toBeVisible();
  });

  test("a change of key clears a finished result and cancels a running one", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult() },
    ]);
    const screen = await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .poll(() => bodyText())
      .toContain("The attack used 513 chosen plaintexts and took");
    await screen.rerender(
      <Attacks keyBytes={fromHex(OTHER_KEY)} keyHex={OTHER_KEY} />,
    );
    await expect
      .element(page.getByRole("heading", { name: "No attack run yet" }))
      .toBeVisible();
    expect(bodyText()).not.toContain(
      "The attack used 513 chosen plaintexts and took",
    );
  });
});

describe("How it breaks for AES: the side channel and the demo box", () => {
  test("the demo box names the toy parameters and the scope of the result", async () => {
    await render(<Attacks />);
    await expect
      .element(page.getByRole("heading", { name: "Demo versus real AES" }))
      .toBeVisible();
    await expect.poll(() => bodyText()).toContain("Toy parameters");
    await expect
      .element(
        page.getByText(
          "Full AES is not broken. This demo attacks a cut of the cipher to 4 rounds. Its result does not carry over to 10 rounds.",
        ),
      )
      .toBeVisible();
  });

  test("the side-channel block is labelled simulated and marks the lines the first round touches", async () => {
    await render(<Attacks />);
    await expect
      .element(
        page.getByRole("heading", {
          name: "Attacks on implementations, not on AES itself",
        }),
      )
      .toBeVisible();
    await expect.poll(() => bodyText()).toContain("Simulated");
    const lines = Array.from(
      document.querySelectorAll<HTMLElement>(".side-channel__line"),
    );
    expect(lines).toHaveLength(16);
    const touched = lines.filter((line) =>
      line.classList.contains("side-channel__line--touched"),
    );
    // The Appendix B block and key touch 12 of the 16 lines in the first round.
    expect(touched).toHaveLength(12);
    expect(bodyText()).toContain("touched");
  });

  test("the side-channel lines change with the block", async () => {
    const zeroBlock = new Uint8Array(16);
    await render(<Attacks block={zeroBlock} />);
    const lines = Array.from(
      document.querySelectorAll<HTMLElement>(".side-channel__line--touched"),
    );
    // The block of zeros looks up key bytes only, which touch the lines of the key's high nibbles.
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.length).toBeLessThanOrEqual(16);
  });
});

describe("How it breaks for AES: layout", () => {
  for (const width of [320, 375, 768, 1024, 1280]) {
    test(`no sideways page scroll at ${width} px`, async () => {
      await page.viewport(width, 900);
      await render(<Attacks />);
      await expect
        .element(page.getByRole("heading", { name: "How it breaks" }))
        .toBeVisible();
      const root = document.documentElement;
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
    });
  }
});

// The class word of each byte in the sums grid, in the order the grid shows them.
function sumClasses(): string[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".sums-cell__class"),
    (cell) => cell.textContent ?? "",
  );
}

// The byte indexes in the order a candidate grid shows them.
function gridOrder(): string[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".candidate-grid__index"),
    (cell) => cell.textContent ?? "",
  );
}

describe("How it breaks for AES: the sums classes, the worked guess and the story order", () => {
  test("the sums view offers rounds 1 to 4, and classes the bytes after each round", async () => {
    await render(<Attacks />);
    await page.getByRole("button", { name: "Why the sums balance" }).click();
    await expect
      .element(page.getByRole("button", { name: "After round 4" }))
      .toBeVisible();
    await page.getByRole("button", { name: "After round 1" }).click();
    await expect
      .poll(() => sumClasses().filter((c) => c === "all 256").length)
      .toBe(4);
    expect(sumClasses().filter((c) => c === "same")).toHaveLength(12);
    await expect
      .poll(() => bodyText())
      .toContain(
        "After round 1, 4 bytes take every value once and 12 stay the same",
      );
    await page.getByRole("button", { name: "After round 2" }).click();
    await expect
      .poll(() => sumClasses().filter((c) => c === "all 256").length)
      .toBe(16);
    await page.getByRole("button", { name: "After round 3" }).click();
    await expect
      .poll(() => sumClasses().filter((c) => c === "mixed").length)
      .toBe(16);
    await expect
      .poll(() => bodyText())
      .toContain("Bytes that sum to 00: 16 of 16.");
    await page.getByRole("button", { name: "After round 4" }).click();
    await expect
      .poll(() => bodyText())
      .toContain("the sums are no longer 00 in general");
    expect(bodyText()).not.toContain("Bytes that sum to 00: 16 of 16.");
  });

  test("the candidate grid reads down the columns with a caption, like the other AES grids", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult() },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .poll(() => bodyText())
      .toContain("Possible values left for each byte of round key 4");
    expect(gridOrder().slice(0, 8)).toEqual([
      "0",
      "4",
      "8",
      "12",
      "1",
      "5",
      "9",
      "13",
    ]);
  });

  test("the stage after set 1 tests one guess that stays and one that is ruled out, for a selected byte", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult() },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await expect
      .poll(() => bodyText())
      .toContain(
        "Guess 00 stays. Take byte 0 of the 256 ciphertexts, XOR the guess, undo the S-box, then XOR all 256 results = 00.",
      );
    await expect
      .poll(() => bodyText())
      .toContain(
        "Guess 01 is ruled out. Take byte 0 of the 256 ciphertexts, XOR the guess, undo the S-box, then XOR all 256 results = 7b, not 00.",
      );
    await page
      .getByRole("combobox", { name: "Byte to test" })
      .selectOptions("Byte 3, 4 of 16");
    await expect
      .poll(() => bodyText())
      .toContain("Guess 33 stays. Take byte 3 of the 256 ciphertexts");
    await expect
      .poll(() => bodyText())
      .toContain("Guess 04 is ruled out. Take byte 3 of the 256 ciphertexts");
  });

  test("the stages sit above the recovered keys, and the run opens at stage 1", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult() },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .element(
        page.getByRole("heading", {
          name: "Stages of the run, 1 of 4: Before any set",
        }),
      )
      .toBeVisible();
    const stageHeading = document.getElementById("attack-stages-title");
    const keyLabel = Array.from(
      document.querySelectorAll<HTMLElement>(".aes-attacks__key-label"),
    ).find((label) => label.textContent === "Round key 4");
    expect(stageHeading).not.toBeNull();
    expect(keyLabel).toBeDefined();
    expect(
      (stageHeading as Node).compareDocumentPosition(keyLabel as Node) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test("a check stage with one combination left says so in the singular", async () => {
    const oneLeft = SCRIPT_STAGES.map((stage) =>
      stage.id === "check"
        ? { ...stage, candidates: new Array<number>(16).fill(1) }
        : stage,
    );
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult({ stages: oneLeft }) },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    for (let step = 0; step < 3; step++) {
      await page.getByRole("button", { name: "Next" }).click();
    }
    await expect
      .poll(() => bodyText())
      .toContain("The 1 combination left is run through the key schedule");
  });

  test("the side channel states what a learner should conclude, and the ECB link is in place", async () => {
    await render(<Attacks />);
    await expect
      .poll(() => bodyText())
      .toContain(
        "An attacker who knows the plaintext byte and sees which line one lookup touched learns the first hex digit of that key byte.",
      );
    await expect
      .poll(() => bodyText())
      .toContain(
        "Most real AES failures come from how blocks are chained, which the ECB page will cover.",
      );
    const link = document.querySelector<HTMLAnchorElement>(
      'a[href="/ciphers/ecb"]',
    );
    expect(link?.textContent).toBe("ECB page");
  });

  test("the demo box says Not applicable for the full-AES work figure, with no cited-source line", async () => {
    await render(<Attacks />);
    await expect.poll(() => bodyText()).toContain("Not applicable");
    expect(bodyText()).not.toContain(
      "No work figure is shown without a cited source",
    );
  });
});

describe("How it breaks for AES: the copy of set 1", () => {
  test("set 1 says a wrong guess can also stay by chance, and set 2 removes most of those", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult() },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await expect
      .poll(() => bodyText())
      .toContain(
        "A wrong guess can also stay by chance, and set 2 removes most of those.",
      );
  });
});

describe("How it breaks for AES: the worked stage, the time and the block", () => {
  test("after set 1, the guess that stays is the byte the run recovered, and a chance survivor set 2 rules out is named", async () => {
    const checks = SCRIPT_CHECKS.map((check, index) =>
      index === 0
        ? { ...check, setOneKept: [0x00, 0x53], setTwoKept: [0x00] }
        : check,
    );
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult({ setOneChecks: checks }) },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await expect
      .poll(() => bodyText())
      .toContain("Guess 00 stays. Take byte 0 of the 256 ciphertexts");
    await expect
      .poll(() => bodyText())
      .toContain(
        "Guess 53 also stays, but only by chance. Set 2 rules it out.",
      );
  });

  test("a run that took 12.4 ms shows 12 ms in the sentence and in the demo table", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult({ elapsedMs: 12.4 }) },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .poll(() => bodyText())
      .toContain(
        "The attack used 513 chosen plaintexts and took 12 ms in this browser.",
      );
    await expect
      .poll(() => bodyText())
      .toContain("12 ms in this browser, for the last run");
  });

  test("a run under 1 ms says under 1 ms in both places", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult({ elapsedMs: 0.2 }) },
    ]);
    await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .poll(() => bodyText())
      .toContain("took under 1 ms in this browser.");
    await expect
      .poll(() => bodyText())
      .toContain("Under 1 ms in this browser, for the last run");
  });

  test("a block change keeps a finished result on screen and does not run the attack again", async () => {
    useScriptedWorker((jobId) => [
      { type: "done", jobId, result: scriptedResult({ elapsedMs: 12.4 }) },
    ]);
    const screen = await render(<Attacks />);
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .poll(() => bodyText())
      .toContain("took 12 ms in this browser.");
    const other = Uint8Array.from({ length: 16 }, (_, index) => index);
    await screen.rerender(<Attacks block={other} />);
    expect(bodyText()).toContain("took 12 ms in this browser.");
    expect(created).toHaveLength(1);
  });

  test("the sums body says how the sums are taken, with byte 0 varied (AES-146)", async () => {
    await render(<Attacks />);
    await page.getByRole("button", { name: "Why the sums balance" }).click();
    await expect
      .poll(() => bodyText())
      .toContain(
        "Fix every byte of the plaintext except byte 0. Let byte 0 take all 256 values. For each byte of the state, look at the 256 values it takes, and XOR them together to get its sum.",
      );
  });

  test("the side channel says that real table layouts differ (AES-155)", async () => {
    await render(<Attacks />);
    expect(bodyText()).toContain("Real table layouts differ.");
  });

  test("the attack map shows 2 to the 128 as a superscript in the full AES row (AES-127 copy)", async () => {
    await render(<Attacks />);
    const cell = Array.from(document.querySelectorAll("td")).find((td) =>
      td.textContent?.includes("keys for exhaustive search"),
    );
    expect(cell?.querySelector("sup")?.textContent).toBe("128");
    expect(cell?.textContent?.startsWith("2128 keys")).toBe(true);
  });
});
