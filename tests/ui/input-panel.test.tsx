import { useState, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import {
  EXAMPLES,
  WORKED_EXAMPLE,
} from "../../app/algorithms/vigenere/examples";
import { InputPanel, type InputMode } from "../../app/ui/input/InputPanel";
import {
  keyErrorMessage,
  textLimitMessage,
} from "../../app/algorithms/vigenere/inputRules";
import { ANALYSIS_CHAR_LIMIT } from "../../app/engine/limits";
import { checkKey, lettersOf } from "../../app/engine/vigenere";

type HarnessProps = {
  text?: string;
  keyRaw?: string;
  lastValidKey?: string;
  differsFromExample?: boolean;
  acceptedUnverified?: boolean;
  onConfirmReset?: () => void;
  keyArea?: ReactNode;
  actions?: ReactNode;
};

// Keeps the reset dialog state the way the algorithm page does.
function Harness({
  text = "ATTACKATDAWN",
  keyRaw = "LEMON",
  lastValidKey = "LEMON",
  differsFromExample = false,
  acceptedUnverified = false,
  onConfirmReset = () => {},
  keyArea,
  actions,
}: HarnessProps) {
  const [resetOpen, setResetOpen] = useState(false);
  const [mode, setMode] = useState<InputMode>("encrypt");
  // The algorithm page computes these messages and counts with the same helpers.
  const keyCheck = checkKey(keyRaw);
  const keyMessage = keyCheck.ok
    ? null
    : keyErrorMessage(keyCheck.error, lastValidKey);
  const characters = Array.from(text);
  return (
    <InputPanel
      mode={mode}
      onModeChange={setMode}
      text={text}
      onTextChange={() => {}}
      keyRaw={keyRaw}
      onKeyChange={() => {}}
      keyMessage={keyMessage}
      keyLetterCount={keyCheck.ok ? keyCheck.key.length : lastValidKey.length}
      analysedLetters={
        lettersOf(characters.slice(0, ANALYSIS_CHAR_LIMIT).join("")).length
      }
      limitMessage={textLimitMessage(characters.length)}
      examples={EXAMPLES.map(({ id, label }) => ({ id, label }))}
      selectedExampleId={WORKED_EXAMPLE.id}
      exampleSourceNote={null}
      onSelectExample={() => {}}
      differsFromExample={differsFromExample}
      onConfirmReset={onConfirmReset}
      resetOpen={resetOpen}
      setResetOpen={setResetOpen}
      acceptedUnverified={acceptedUnverified}
      keyArea={keyArea}
      actions={actions}
    />
  );
}

const SPACE_MESSAGE =
  "Key letters must be A to Z. Remove the space. Showing results for the last valid key: LEMON.";
const EMPTY_MESSAGE =
  "Enter a key. The key needs at least one letter. Showing results for the last valid key: LEMON.";
const TOO_LONG_MESSAGE =
  "Keys are limited to 64 letters so the key row stays readable. Showing results for the last valid key: LEMON.";

test("a key with a space names the space and keeps showing the last valid key", async () => {
  await render(<Harness keyRaw="LE MON" lastValidKey="LEMON" />);
  await expect
    .element(page.getByTestId("key-message"))
    .toHaveTextContent(SPACE_MESSAGE);
  await expect
    .element(page.getByTestId("key-announcement"))
    .toHaveTextContent(SPACE_MESSAGE);
});

test("an empty key shows the empty-key message", async () => {
  await render(<Harness keyRaw="" lastValidKey="LEMON" />);
  await expect
    .element(page.getByTestId("key-message"))
    .toHaveTextContent(EMPTY_MESSAGE);
});

test("a key of 65 letters shows the too-long message", async () => {
  await render(<Harness keyRaw={"A".repeat(65)} lastValidKey="LEMON" />);
  await expect
    .element(page.getByTestId("key-message"))
    .toHaveTextContent(TOO_LONG_MESSAGE);
});

test("a key of 64 letters shows no key message", async () => {
  await render(<Harness keyRaw={"A".repeat(64)} />);
  await expect.element(page.getByTestId("key-message")).not.toBeInTheDocument();
});

test("empty text shows the empty-state heading", async () => {
  await render(<Harness text="" />);
  await expect
    .element(page.getByRole("heading", { name: "Nothing to analyse yet" }))
    .toBeVisible();
});

test("401 letters show the player limit and the count line", async () => {
  await render(<Harness text={"A".repeat(401)} />);
  await expect
    .element(page.getByTestId("text-limit"))
    .toHaveTextContent(
      "The player shows the first 400 characters. Analysis uses up to 4,000 characters.",
    );
  await expect
    .element(page.getByTestId("text-count"))
    .toHaveTextContent("401 of 400 characters. Letters analysed: 401.");
});

test("Reset to example applies at once when the input matches the example", async () => {
  const onConfirmReset = vi.fn();
  await render(
    <Harness differsFromExample={false} onConfirmReset={onConfirmReset} />,
  );
  await page.getByRole("button", { name: "Reset to example" }).click();
  expect(onConfirmReset).toHaveBeenCalledTimes(1);
  await expect
    .element(page.getByRole("dialog", { name: "Replace input" }))
    .not.toBeInTheDocument();
});

test("Reset to example opens the dialog first and replaces only on Replace input", async () => {
  const onConfirmReset = vi.fn();
  await render(
    <Harness differsFromExample={true} onConfirmReset={onConfirmReset} />,
  );
  await page.getByRole("button", { name: "Reset to example" }).click();
  await expect
    .element(page.getByRole("dialog", { name: "Replace input" }))
    .toBeVisible();
  expect(onConfirmReset).not.toHaveBeenCalled();
  await page
    .getByRole("button", { name: "Replace input", exact: true })
    .click();
  expect(onConfirmReset).toHaveBeenCalledTimes(1);
});

test("Keep my input closes the dialog without replacing the input", async () => {
  const onConfirmReset = vi.fn();
  await render(
    <Harness differsFromExample={true} onConfirmReset={onConfirmReset} />,
  );
  await page.getByRole("button", { name: "Reset to example" }).click();
  await page.getByRole("button", { name: "Keep my input" }).click();
  await expect
    .element(page.getByRole("dialog", { name: "Replace input" }))
    .not.toBeInTheDocument();
  expect(onConfirmReset).not.toHaveBeenCalled();
});

test("a keyArea slot replaces the text key field and Reset to example still works", async () => {
  const onConfirmReset = vi.fn();
  await render(
    <Harness
      differsFromExample={false}
      onConfirmReset={onConfirmReset}
      keyArea={<p data-testid="stub-key-area">Stub key area</p>}
    />,
  );
  await expect
    .element(page.getByTestId("stub-key-area"))
    .toHaveTextContent("Stub key area");
  expect(document.getElementById("key-input")).toBeNull();
  await page.getByRole("button", { name: "Reset to example" }).click();
  expect(onConfirmReset).toHaveBeenCalledTimes(1);
});

test("an actions node renders in the third row and nothing renders without it", async () => {
  await render(
    <Harness actions={<button type="button">Stub action</button>} />,
  );
  await expect
    .element(
      page
        .getByTestId("input-actions")
        .getByRole("button", { name: "Stub action" }),
    )
    .toBeVisible();
});

test("without actions the third row is absent", async () => {
  await render(<Harness />);
  expect(document.querySelector("[data-testid='input-actions']")).toBeNull();
  expect(document.getElementById("key-input")).not.toBeNull();
});

test("an accepted candidate that is not verified is labelled beside the key", async () => {
  await render(<Harness acceptedUnverified={true} />);
  await expect
    .element(page.getByTestId("accepted-unverified"))
    .toHaveTextContent("Accepted candidate, not verified");
});

test("showDecrypt off renders no mode control, and the example and reset controls stay", async () => {
  await render(
    <InputPanel
      mode="encrypt"
      onModeChange={() => {}}
      text=""
      onTextChange={() => {}}
      keyRaw=""
      onKeyChange={() => {}}
      keyMessage={null}
      keyLetterCount={0}
      analysedLetters={0}
      limitMessage={null}
      examples={[{ id: "a", label: "A" }]}
      selectedExampleId="a"
      exampleSourceNote={null}
      onSelectExample={() => {}}
      differsFromExample={false}
      onConfirmReset={() => {}}
      resetOpen={false}
      setResetOpen={() => {}}
      acceptedUnverified={false}
      showDecrypt={false}
    />,
  );
  expect(document.querySelector('[aria-label="Mode"]')).toBeNull();
  expect(document.body.textContent).not.toContain("Decrypt");
  expect(document.body.textContent).toContain("Reset to example");
});
