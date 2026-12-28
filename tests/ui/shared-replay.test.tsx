// The shared replay panel (app/ui/attacks/ReplayPanel.tsx). It is tested with a plain step view and no engine, so
// what it reads comes only from its props: the heading, the unit names, the counter, the key rows, the notices, the
// empty text and the step note. Two panels on one page keep their own players.
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { ReplayPanel, type ReplayUnit } from "../../app/ui/attacks/ReplayPanel";

const LAST = 3;
const SWAP: ReplayUnit = { one: "swap", many: "swaps" };
const MOVE: ReplayUnit = { one: "move", many: "moves" };

function noteAt(index: number): string {
  return `Step note ${index}.`;
}

// A step view that shows its index, so a test can read which step the page drew.
function stepView(index: number) {
  return <p className="test-step-view">{`Drawn step ${index}`}</p>;
}

function sectionsOnPage(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".replay"));
}

function transport(section: Element, label: string): HTMLElement {
  const button = section.querySelector<HTMLElement>(
    `button[aria-label="${label}"]`,
  );
  if (button === null) throw new Error(`no ${label} button in the replay`);
  return button;
}

function counterOf(section: Element): string {
  return section.querySelector(".transport__counter")?.textContent ?? "";
}

function stepTextOf(section: Element): string {
  return section.querySelector(".replay__step-text")?.textContent ?? "";
}

function drawnOf(section: Element): string {
  return section.querySelector(".test-step-view")?.textContent ?? "";
}

describe("the shared replay panel copy", () => {
  test("the default heading, the intro and the swap counter and slider read as before", async () => {
    await render(
      <ReplayPanel
        intro="Each step does one thing."
        unit={SWAP}
        lastIndex={LAST}
        noteAt={noteAt}
        renderStep={stepView}
      />,
    );
    const section = sectionsOnPage()[0];
    if (section === undefined) throw new Error("no replay on the page");
    expect(section.querySelector("h3")?.textContent).toBe(
      "Replay the best restart",
    );
    expect(section.querySelector("p")?.textContent).toBe(
      "Each step does one thing.",
    );
    expect(counterOf(section)).toBe(`Swap 0 of ${LAST}`);
    await expect
      .element(page.getByRole("slider", { name: "Swap" }))
      .toBeInTheDocument();
  });

  test("a custom heading replaces the default", async () => {
    await render(
      <ReplayPanel
        heading="Replay the best round"
        intro="Intro."
        unit={MOVE}
        lastIndex={LAST}
        noteAt={noteAt}
        renderStep={stepView}
      />,
    );
    const section = sectionsOnPage()[0];
    expect(section?.querySelector("h3")?.textContent).toBe(
      "Replay the best round",
    );
  });

  test("the unit names the counter and the slider, and the key rows", async () => {
    await render(
      <ReplayPanel
        intro="Intro."
        unit={MOVE}
        lastIndex={LAST}
        noteAt={noteAt}
        renderStep={stepView}
      />,
    );
    const section = sectionsOnPage()[0];
    if (section === undefined) throw new Error("no replay on the page");
    expect(counterOf(section)).toBe(`Move 0 of ${LAST}`);
    await expect
      .element(page.getByRole("slider", { name: "Move" }))
      .toBeInTheDocument();
    await userEvent.click(transport(section, "Keyboard keys"));
    await expect
      .poll(() => document.querySelector('[role="dialog"]')?.textContent ?? "")
      .toContain("Step forward one move");
    expect(
      document.querySelector('[role="dialog"]')?.textContent ?? "",
    ).toContain("Go to start (move 0)");
  });

  test("notes and notices render above the player, in their own classes", async () => {
    await render(
      <ReplayPanel
        intro="Intro."
        notes={["Restart 2 is replayed."]}
        notices={["The log stopped early."]}
        unit={SWAP}
        lastIndex={LAST}
        noteAt={noteAt}
        renderStep={stepView}
      />,
    );
    const section = sectionsOnPage()[0];
    if (section === undefined) throw new Error("no replay on the page");
    const note = section.querySelector("p.label-muted");
    expect(note?.textContent).toBe("Restart 2 is replayed.");
    const notice = section.querySelector("p.replay__notice");
    expect(notice?.textContent).toBe("The log stopped early.");
    expect(note?.compareDocumentPosition(notice ?? note) ?? 0).toBeGreaterThan(
      0,
    );
    expect(
      notice?.compareDocumentPosition(
        section.querySelector(".replay__player") ?? notice,
      ) ?? 0,
    ).toBeGreaterThan(0);
  });

  test("with no steps the panel shows the empty text and no transport", async () => {
    await render(
      <ReplayPanel
        intro="Intro."
        unit={SWAP}
        lastIndex={0}
        noteAt={noteAt}
        renderStep={stepView}
        emptyText="Nothing to replay here."
      />,
    );
    const section = sectionsOnPage()[0];
    if (section === undefined) throw new Error("no replay on the page");
    expect(section.textContent).toContain("Nothing to replay here.");
    expect(section.querySelector(".transport")).toBeNull();
    expect(section.querySelector(".test-step-view")).toBeNull();
  });

  test("with no steps and no empty text the panel shows no player", async () => {
    await render(
      <ReplayPanel
        intro="Intro."
        unit={SWAP}
        lastIndex={0}
        noteAt={noteAt}
        renderStep={stepView}
      />,
    );
    const section = sectionsOnPage()[0];
    expect(section?.querySelector(".transport")).toBeNull();
    expect(section?.querySelector(".replay__player")).toBeNull();
  });
});

describe("the shared replay panel steps", () => {
  test("a step draws the page's view and its note, and the counter follows", async () => {
    await render(
      <ReplayPanel
        intro="Intro."
        unit={SWAP}
        lastIndex={LAST}
        noteAt={noteAt}
        renderStep={stepView}
      />,
    );
    const section = sectionsOnPage()[0];
    if (section === undefined) throw new Error("no replay on the page");
    expect(drawnOf(section)).toBe("Drawn step 0");
    await userEvent.click(transport(section, "Step forward"));
    await expect.poll(() => counterOf(section)).toBe(`Swap 1 of ${LAST}`);
    await expect.poll(() => drawnOf(section)).toBe("Drawn step 1");
    await expect.poll(() => stepTextOf(section)).toBe("Step note 1.");
  });
});

describe("two shared replays on one page", () => {
  test("stepping one replay leaves the other where it was", async () => {
    await render(
      <>
        <ReplayPanel
          intro="First."
          unit={SWAP}
          lastIndex={LAST}
          noteAt={noteAt}
          renderStep={stepView}
        />
        <ReplayPanel
          intro="Second."
          unit={MOVE}
          lastIndex={LAST}
          noteAt={noteAt}
          renderStep={stepView}
        />
      </>,
    );
    const [one, two] = sectionsOnPage();
    if (one === undefined || two === undefined) {
      throw new Error("two replays are missing");
    }
    await userEvent.click(transport(one, "Step forward"));
    await userEvent.click(transport(one, "Step forward"));
    await expect.poll(() => counterOf(one)).toBe(`Swap 2 of ${LAST}`);
    await expect.poll(() => counterOf(two)).toBe(`Move 0 of ${LAST}`);
    await userEvent.click(transport(two, "Step forward"));
    await expect.poll(() => counterOf(two)).toBe(`Move 1 of ${LAST}`);
    await expect.poll(() => counterOf(one)).toBe(`Swap 2 of ${LAST}`);
  });
});
