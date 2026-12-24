// The substitution reliability note sits above Run, and the restart study table sits under it. Every rate
// the note and the table show is read from the committed table (app/algorithms/substitution/attacks/
// reliability.json). Nothing blocks Run (CONTEXT D-10), and no rate literal is typed in the page code.
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import reliabilityTable from "../../app/algorithms/substitution/attacks/reliability.json";
import { idleRun } from "../../app/algorithms/substitution/searchRun";
import {
  restartStudyRows,
  substitutionReliability,
  substitutionReliabilityCopy,
} from "../../app/algorithms/substitution/reliability";
import { SearchRunner } from "../../app/algorithms/substitution/ui/SearchRunner";
import runnerSource from "../../app/algorithms/substitution/ui/SearchRunner.tsx?raw";
import reliabilitySource from "../../app/algorithms/substitution/reliability.ts?raw";

// The stored grid row for a measured length (20 restarts), read from the committed file.
function gridRowFor(letters: number) {
  const row = reliabilityTable.rows.find((item) => item.letters === letters);
  if (row === undefined) throw new Error(`no stored grid row for ${letters}`);
  return row;
}

// The stored restart study row for a length and a restart count.
function studyRowFor(letters: number, restarts: number) {
  const row = reliabilityTable.restartStudy.rows.find(
    (item) => item.letters === letters && item.restarts === restarts,
  );
  if (row === undefined) {
    throw new Error(
      `no stored study row for ${letters} letters, ${restarts} restarts`,
    );
  }
  return row;
}

function groupedCount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function noteText(): string {
  return (
    document.querySelector('.search-runner [role="note"]')?.textContent ?? ""
  );
}

function runButton(): HTMLButtonElement {
  const button = Array.from(document.querySelectorAll("button")).find(
    (item) => item.textContent?.trim() === "Run search",
  );
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error("the Run search button is missing");
  }
  return button;
}

function restartTable(): HTMLTableElement {
  const table = document.querySelector('table[aria-label="Restart study"]');
  if (!(table instanceof HTMLTableElement)) {
    throw new Error("the restart study table is missing");
  }
  return table;
}

async function renderRunner(letterCount: number) {
  await render(
    <SearchRunner
      run={idleRun()}
      letterCount={letterCount}
      onRun={() => {}}
      onStop={() => {}}
    />,
  );
}

describe("the substitution reliability note", () => {
  test("a 200 letter text reads its rate from the committed grid row and says Marginal", async () => {
    await renderRunner(200);
    const row = gridRowFor(200);
    const text = noteText();
    expect(text).toContain(
      `In our tests with ${row.letters} letters and 20 restarts, the search recovered the key in ${groupedCount(row.successes)} of ${groupedCount(row.texts)} texts.`,
    );
    expect(text).toContain("Band: Marginal.");
    expect(text).toContain(
      "A text counts as recovered when the best key decrypts every letter of it exactly. A letter that never occurs in the text cannot be determined, so it does not count.",
    );
    expect(text).not.toContain("the next shorter measured length");
  });

  test("a 150 letter text names the 120 letter row and says it used the next shorter length", async () => {
    await renderRunner(150);
    const row = gridRowFor(120);
    const text = noteText();
    expect(text).toContain(
      `In our tests with ${row.letters} letters and 20 restarts, the search recovered the key in ${groupedCount(row.successes)} of ${groupedCount(row.texts)} texts.`,
    );
    expect(text).toContain(
      "Measured at 120 letters, the next shorter measured length, because this text has 150 letters.",
    );
  });

  test("with the table absent the note reads Not measured, and Run stays enabled", async () => {
    const lookup = substitutionReliability(200, 20, null);
    expect(lookup.status).toBe("not-measured");
    expect(substitutionReliabilityCopy(lookup).lead).toBe("Not measured");
    await renderRunner(200);
    expect(runButton().disabled).toBe(false);
  });

  test("the restart study table shows the 20 and 60 restart rows for each studied length", async () => {
    await renderRunner(200);
    const table = restartTable();
    const headings = Array.from(
      table.querySelectorAll("thead th"),
      (cell) => cell.textContent,
    );
    expect(headings).toEqual(["Letters", "20 restarts", "60 restarts"]);
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(4);
    [40, 80, 120, 200].forEach((letters, index) => {
      const cells = Array.from(rows[index]?.querySelectorAll("td") ?? []);
      expect(cells[0]?.textContent).toBe(String(letters));
      [20, 60].forEach((restarts, column) => {
        const row = studyRowFor(letters, restarts);
        expect(cells[column + 1]?.textContent).toBe(
          `${row.successes} of ${row.texts}, ${(row.rate * 100).toFixed(1)} percent`,
        );
      });
      // On a phone the heading row is not shown, so each value carries its own heading.
      expect(cells.map((cell) => cell.getAttribute("data-label"))).toEqual(
        headings,
      );
    });
    expect(restartStudyRows()).toHaveLength(8);
  });

  test("the note sits above the Run search button in document order, and Run stays enabled", async () => {
    await renderRunner(200);
    const note = document.querySelector('.search-runner [role="note"]');
    const run = runButton();
    expect(note).not.toBeNull();
    const above = Boolean(
      note &&
      note.compareDocumentPosition(run) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(above).toBe(true);
    expect(run.disabled).toBe(false);
  });

  test("no decimal rate literal is typed in the runner or the reliability module", () => {
    const pattern = /\b0?\.\d{2,3}\b/g;
    expect(runnerSource.match(pattern) ?? []).toEqual([]);
    expect(reliabilitySource.match(pattern) ?? []).toEqual([]);
  });

  test("a restart count above the measured counts uses the next lower count and says so", () => {
    const lookup = substitutionReliability(400, 60);
    expect(lookup.measuredLength).toBe(400);
    expect(lookup.measuredRestarts).toBe(20);
    expect(substitutionReliabilityCopy(lookup).body).toContain(
      "Measured with 20 restarts, the next lower measured count, because 60 restarts were not measured at this length.",
    );
  });

  test("a restart count below the lowest measured count shows Not measured", () => {
    const lookup = substitutionReliability(200, 10);
    expect(lookup.status).toBe("not-measured");
    expect(substitutionReliabilityCopy(lookup).lead).toBe("Not measured");
  });

  test("a text shorter than the shortest measured length shows Not measured", () => {
    const lookup = substitutionReliability(30, 20);
    expect(lookup.status).toBe("not-measured");
  });

  test("a text longer than 400 letters reads its note from the first 400", () => {
    const lookup = substitutionReliability(500, 20);
    expect(lookup.measuredLength).toBe(400);
    expect(substitutionReliabilityCopy(lookup).body).toContain(
      "The note reads from the first 400 letters of this text.",
    );
  });
});
