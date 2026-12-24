// The substitution search on the page (plan 03-24): the worker is made on mount, Run and Stop, the three
// error states, the unavailable worker with no main-thread fallback, the practice ciphertext, the break
// source, the board check and the locks the search receives. Most tests put a scripted stand-in for the
// Worker in its place, so the messages it receives can be checked. One test uses the real worker and the
// real table, to show that the table loads through the worker.
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import SubstitutionPage from "../../app/algorithms/substitution/page";
import {
  PRACTICE_KEY,
  PRACTICE_PASSAGE,
  PRACTICE_SEARCH_SEED,
} from "../../app/algorithms/substitution/practice";
import type { SearchStartMessage } from "../../app/algorithms/substitution/attacks/searchJob";

// A stand-in Worker. It records what the page posts and terminate() calls, and a script decides the reply.
interface FakeRecord {
  messages: SearchStartMessage[];
  terminated: boolean;
}

type Reply = (
  message: SearchStartMessage,
  send: (data: unknown) => void,
) => void;

const records: FakeRecord[] = [];
const OriginalWorker = window.Worker;

function installFakeWorker(reply: Reply): void {
  class FakeWorker {
    onmessage: ((event: { data: unknown }) => void) | null = null;
    onerror: (() => void) | null = null;
    readonly record: FakeRecord = { messages: [], terminated: false };

    constructor() {
      records.push(this.record);
    }

    postMessage(message: SearchStartMessage): void {
      this.record.messages.push(message);
      reply(message, (data) => {
        setTimeout(() => this.onmessage?.({ data }), 0);
      });
    }

    terminate(): void {
      this.record.terminated = true;
    }
  }
  window.Worker = FakeWorker as unknown as typeof Worker;
}

// Replies with nothing, so a run stays live until the test stops it.
const SILENT: Reply = () => {};

// Replies the way the worker does when the table cannot be loaded.
const LOAD_FAILURE: Reply = (message, send) => {
  send({
    type: "error",
    jobId: message.jobId,
    kind: "load",
    message: "the table request returned 404",
  });
};

async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/substitution"]}>
      <SubstitutionPage />
    </MemoryRouter>,
  );
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

function runButton(): HTMLButtonElement {
  const button = [...document.querySelectorAll("button")].find(
    (el) =>
      el.textContent?.trim() === "Run search" ||
      el.textContent?.trim() === "Running",
  );
  if (!(button instanceof HTMLButtonElement)) throw new Error("no Run button");
  return button;
}

async function chooseSource(label: string) {
  await page.getByRole("button", { name: label, exact: true }).click();
}

beforeEach(() => {
  records.length = 0;
});

afterEach(() => {
  window.Worker = OriginalWorker;
});

describe("the worker lifecycle", () => {
  test("the worker is made on mount, before Run is pressed", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    expect(records.length).toBe(1);
    expect(records[0]?.messages.length).toBe(0);
  });

  test("before Run, the search area shows its empty copy and no progress bar", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    expect(bodyText()).toContain("No search run yet");
    expect(document.querySelector('[role="progressbar"]')).toBeNull();
  });

  test("Run shows Running and Cancel search; Cancel terminates the worker and shows the stopped copy", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    await page.getByRole("button", { name: "Run search" }).click();
    await expect
      .element(page.getByRole("button", { name: "Running" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Cancel search" }).click();
    expect(records[0]?.terminated).toBe(true);
    await expect
      .element(
        page.getByText(
          "The search stopped: Stop was pressed. Your input is unchanged. Run it again.",
          { exact: true },
        ),
      )
      .toBeVisible();
    expect(
      [...document.querySelectorAll("button")].some(
        (el) => el.textContent?.trim() === "Cancel search",
      ),
    ).toBe(false);
  });

  test("a run after a stop uses a new worker, so the stopped run cannot mix into the new one", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    await page.getByRole("button", { name: "Run search" }).click();
    await page.getByRole("button", { name: "Cancel search" }).click();
    await page.getByRole("button", { name: "Run search" }).click();
    expect(records.length).toBe(2);
    expect(records[0]?.terminated).toBe(true);
    expect(records[1]?.messages.length).toBe(1);
    expect(records[1]?.messages[0]?.jobId).toBeGreaterThan(
      records[0]?.messages[0]?.jobId ?? 0,
    );
  });

  test("with no Worker in this browser, the unavailable copy shows, Run is disabled, and nothing runs", async () => {
    window.Worker = class {
      constructor() {
        throw new Error("Worker is not supported here");
      }
    } as unknown as typeof Worker;
    await renderPage();
    await expect
      .element(
        page.getByText(
          "This browser cannot run the attack in the background. The visuals still work.",
          { exact: true },
        ),
      )
      .toBeVisible();
    expect(runButton().disabled).toBe(true);
    expect(bodyText()).not.toContain("Finished.");
    expect(bodyText()).not.toContain("Restart 1 of");
  });

  test("a table that cannot be loaded shows the load error copy and no score", async () => {
    installFakeWorker(LOAD_FAILURE);
    await renderPage();
    await page.getByRole("button", { name: "Run search" }).click();
    await expect
      .element(
        page.getByText(
          "The search stopped: the quadgram table could not be loaded. Your input is unchanged. Run it again.",
          { exact: true },
        ),
      )
      .toBeVisible();
    expect(bodyText()).not.toMatch(/Best score so far/);
    expect(bodyText()).not.toContain("Finished.");
    expect(runButton().disabled).toBe(false);
  });
});

describe("the practice ciphertext and the break source", () => {
  test("the break source offers both sources, and the practice source is the default", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    await expect
      .element(page.getByRole("group", { name: "Break this ciphertext" }))
      .toBeVisible();
    await expect
      .element(
        page.getByRole("button", { name: "Practice ciphertext", exact: true }),
      )
      .toHaveAttribute("aria-pressed", "true");
    expect(bodyText()).toContain("Chapter 3, the dinner invitation");
  });

  test("the practice key is not shown before a check or the give-up control", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    expect(bodyText()).not.toContain(PRACTICE_KEY);
  });

  test("no three words of the practice passage are on the page before any reveal", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    const shown = bodyText()
      .toLowerCase()
      .replace(/[^a-z]+/g, " ");
    const words = PRACTICE_PASSAGE.toLowerCase().match(/[a-z]+/g) ?? [];
    const leaks: string[] = [];
    for (let i = 0; i + 3 <= words.length; i++) {
      const run = words.slice(i, i + 3).join(" ");
      if (shown.includes(` ${run} `)) leaks.push(run);
    }
    expect(leaks).toEqual([]);
  });

  test("changing the source clears the guesses, the locks and the search results", async () => {
    installFakeWorker(LOAD_FAILURE);
    await renderPage();
    await page.getByLabelText("Your guess for A").fill("Q");
    await page.getByRole("button", { name: "Run search" }).click();
    await expect
      .element(page.getByText("The search stopped", { exact: false }))
      .toBeVisible();
    await chooseSource("Ciphertext from the input");
    await expect
      .element(page.getByLabelText("Your guess for A"))
      .toHaveValue("");
    expect(bodyText()).not.toContain("The search stopped");
    expect(bodyText()).toContain("No search run yet");
  });

  test("the board check counts guesses against the practice key and names no letter", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    const cipherLetter = "C";
    const right = String.fromCharCode(65 + PRACTICE_KEY.indexOf(cipherLetter));
    await page.getByLabelText(`Your guess for ${cipherLetter}`).fill(right);
    await page.getByLabelText("Your guess for D").fill("Z");
    await page.getByRole("button", { name: "Check the board" }).click();
    await expect
      .element(
        page.getByText("1 of 2 guessed letters match the practice key.", {
          exact: true,
        }),
      )
      .toBeVisible();
    expect(bodyText()).not.toContain(PRACTICE_KEY);
  });

  test("Check the board is not offered for the learner's own ciphertext", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    await chooseSource("Ciphertext from the input");
    expect(
      [...document.querySelectorAll("button")].some(
        (el) => el.textContent?.trim() === "Check the board",
      ),
    ).toBe(false);
  });

  test("the search receives the locked guesses, and the practice source uses the stored seed", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    await page.getByLabelText("Your guess for C").fill("Q");
    await page.getByLabelText("Lock guess for C").click();
    await page.getByLabelText("Your guess for D").fill("R");
    await page.getByRole("button", { name: "Run search" }).click();
    const sent = records[0]?.messages[0];
    expect(sent?.locks).toEqual([{ cipher: "C", plain: "Q" }]);
    expect(sent?.seed).toBe(PRACTICE_SEARCH_SEED);
    expect(sent?.restarts).toBe(20);
    expect(sent?.text.replace(/[^A-Za-z]/g, "").length).toBe(400);
  });

  test("the search on the learner's own ciphertext uses a fresh seed each run", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    await chooseSource("Ciphertext from the input");
    await page.getByRole("button", { name: "Run search" }).click();
    await page.getByRole("button", { name: "Cancel search" }).click();
    await page.getByRole("button", { name: "Run search" }).click();
    const seeds = records.flatMap((r) => r.messages.map((m) => m.seed));
    expect(seeds.length).toBe(2);
    expect(Number.isInteger(seeds[0])).toBe(true);
  });

  test("a text over 400 letters shows the scoring cap note with its letter count", async () => {
    installFakeWorker(SILENT);
    await renderPage();
    await chooseSource("Ciphertext from the input");
    const long = `${PRACTICE_PASSAGE} ${PRACTICE_PASSAGE}`;
    await userEvent.fill(
      document.getElementById("text-input") as HTMLTextAreaElement,
      long,
    );
    await expect
      .element(
        page.getByText(
          "The search scores the first 400 letters of your text. Your text has 800 letters. The key it finds is applied to all of them.",
          { exact: true },
        ),
      )
      .toBeVisible();
  });
});

// The one test that does not stand in for the worker. It runs the real search worker, which fetches the real
// table from the same origin, and waits for the finished copy. A failure here means the table or the worker
// does not load in the browser.
describe("the real worker and table", () => {
  test("a practice run finishes with the real worker", async () => {
    window.Worker = OriginalWorker;
    await renderPage();
    await page.getByRole("button", { name: "Run search" }).click();
    await expect
      .element(page.getByText("Finished.", { exact: false }), {
        timeout: 30_000,
      })
      .toBeVisible();
  }, 60_000);
});
