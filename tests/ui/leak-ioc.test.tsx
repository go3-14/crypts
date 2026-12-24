import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";
import { IocChart } from "../../app/ui/analysis/IocChart";
import { KasiskiTable } from "../../app/ui/analysis/KasiskiTable";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";
import {
  meanIocByLength,
  suggestedLength,
  topLength,
  type LengthScore,
} from "../../app/analysis/candidates";
import { repeatedSequences, type Repeat } from "../../app/analysis/kasiski";
import { encrypt, lettersOf } from "../../app/engine/vigenere";

function cellsOf(row: Element | null | undefined): string[] {
  if (!row) {
    throw new Error("expected a table row");
  }
  return Array.from(row.querySelectorAll("td"), (td) => td.textContent.trim());
}

function requireButton(root: ParentNode, text: string): HTMLButtonElement {
  const found = Array.from(root.querySelectorAll("button")).find(
    (button) => button.textContent.trim() === text,
  );
  if (!found) {
    throw new Error(`no button named ${text}`);
  }
  return found;
}

// Synthetic repeats for the "show all" check. Each sequence is unique.
function fakeRepeat(i: number): Repeat {
  return {
    sequence: `QZ${String.fromCharCode(65 + i)}XY`,
    length: 5,
    positions: [i, i + 10],
    distances: [10],
    factors: [2, 5, 10],
  };
}

function svgTextsOf(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll("svg text"), (text) =>
    (text.textContent ?? "").trim(),
  );
}

describe("KasiskiTable", () => {
  test("with no wording props the caption and Show all label keep the Vigenere words", async () => {
    const repeats = Array.from({ length: 12 }, (_, i) => fakeRepeat(i));
    const { container } = await render(<KasiskiTable repeats={repeats} />);
    expect(container.querySelector("caption")?.textContent).toBe(
      "Repeated sequences",
    );
    expect(requireButton(container, "Show all 12")).toBeDefined();
  });

  test("with lab wording props the empty copy is the lab copy", async () => {
    const { container } = await render(
      <KasiskiTable
        repeats={[]}
        emptyHeading="No repeats found"
        emptyBody="Repeated sequences of 3 or more letters are needed. Try a longer text."
      />,
    );
    expect(container.querySelector("h4")?.textContent).toBe("No repeats found");
    expect(container.textContent).toContain(
      "Repeated sequences of 3 or more letters are needed. Try a longer text.",
    );
    expect(container.textContent).not.toContain("Kasiski needs");
  });

  test("CIPHERCIPHER shows the sequence with positions counted from 1", async () => {
    const repeats = repeatedSequences("CIPHERCIPHER");
    const { container } = await render(<KasiskiTable repeats={repeats} />);
    const rows = container.querySelectorAll("tbody tr");
    expect(rows.length).toBe(1);
    expect(cellsOf(rows[0])).toEqual(["CIPHER", "6", "1, 7", "6", "2, 3, 6"]);
  });

  test("an empty repeat list shows the No repeats found heading", async () => {
    const { container } = await render(<KasiskiTable repeats={[]} />);
    expect(container.querySelector("h4")?.textContent).toBe("No repeats found");
    expect(container.textContent).toContain(
      "Kasiski needs repeated sequences of 3 or more letters. Try a longer text.",
    );
  });

  test("twelve repeats show ten rows, and Show all 12 expands the table in place", async () => {
    const repeats = Array.from({ length: 12 }, (_, i) => fakeRepeat(i));
    const { container } = await render(<KasiskiTable repeats={repeats} />);
    expect(container.querySelectorAll("tbody tr").length).toBe(10);

    await userEvent.click(requireButton(container, "Show all 12"));
    expect(container.querySelectorAll("tbody tr").length).toBe(12);
    expect(
      Array.from(container.querySelectorAll("button")).some(
        (button) => button.textContent.trim() === "Show all 12",
      ),
    ).toBe(false);
  });
});

describe("IocChart", () => {
  test("the labels of two nearby bars do not overlap", async () => {
    const near = scores.map((score) => ({
      ...score,
      meanIoc: score.length === 6 ? 0.064 : score.length === 7 ? 0.066 : 0.04,
    }));
    const { container } = await render(
      <IocChart
        scores={near}
        suggested={6}
        top={7}
        suggestedWord="Candidate key length"
      />,
    );
    const [first, second] = Array.from(
      container.querySelectorAll(".leak-ioc__flag"),
      (label) => label.getBoundingClientRect(),
    );
    if (first === undefined || second === undefined) {
      throw new Error("a label is missing");
    }
    const apart =
      first.right <= second.left ||
      second.right <= first.left ||
      first.bottom <= second.top ||
      second.bottom <= first.top;
    expect(apart).toBe(true);
  });

  const letters = lettersOf(encrypt(ANALYSIS_EXAMPLE.plaintext, "CIPHER"));
  const scores = meanIocByLength(letters);
  const top = topLength(scores);
  const suggested = suggestedLength(scores);

  test("the top length row is flagged Top and the Suggested marker is drawn", async () => {
    expect(top).not.toBeNull();
    expect(suggested).not.toBeNull();
    const { container } = await render(
      <IocChart
        scores={scores}
        suggested={suggested}
        top={top}
        narrow={false}
      />,
    );
    const topRow = Array.from(container.querySelectorAll("tbody tr")).find(
      (row) => cellsOf(row)[0] === String(top),
    );
    expect(cellsOf(topRow)[2]).toBe("Top");
    expect(container.textContent).toContain("Suggested");
  });

  test("with no wording props the chart marks read Top and Suggested", async () => {
    const { container } = await render(
      <IocChart
        scores={scores}
        suggested={suggested}
        top={top}
        narrow={false}
      />,
    );
    const texts = svgTextsOf(container);
    expect(texts).toContain("Top");
    expect(texts).toContain("Suggested");
  });

  test("with lab wording props the Suggested mark reads Candidate key length", async () => {
    const { container } = await render(
      <IocChart
        scores={scores}
        suggested={suggested}
        top={top}
        narrow={false}
        topWord="Top"
        multipleWord="Multiple of top"
        suggestedWord="Candidate key length"
      />,
    );
    const texts = svgTextsOf(container);
    expect(texts).toContain("Candidate key length");
    expect(texts).not.toContain("Suggested");
    expect(texts).toContain("Top");
  });

  test("all means null shows Nothing to analyse yet and no bars", async () => {
    const empty: LengthScore[] = Array.from({ length: 20 }, (_, i) => ({
      length: i + 1,
      meanIoc: null,
    }));
    const { container } = await render(
      <IocChart scores={empty} suggested={null} top={null} narrow={false} />,
    );
    expect(container.textContent).toContain("Nothing to analyse yet");
    expect(container.querySelectorAll("[data-bar]").length).toBe(0);
  });

  test("the values table has one row per key length from 1 to 20", async () => {
    const { container } = await render(
      <IocChart
        scores={scores}
        suggested={suggested}
        top={top}
        narrow={false}
      />,
    );
    expect(container.querySelectorAll("tbody tr").length).toBe(20);
    expect(requireButton(container, "Show values")).toBeDefined();
  });

  test("the values table is visible without a trigger on a narrow chart", async () => {
    const { container } = await render(
      <IocChart
        scores={scores}
        suggested={suggested}
        top={top}
        narrow={true}
      />,
    );
    expect(container.querySelectorAll("tbody tr").length).toBe(20);
    expect(
      Array.from(container.querySelectorAll("button")).some(
        (button) => button.textContent.trim() === "Show values",
      ),
    ).toBe(false);
  });
});
