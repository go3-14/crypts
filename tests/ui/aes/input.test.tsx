import { useState } from "react";
import { describe, expect, it } from "vitest";
import { page, type Locator } from "vitest/browser";
import { render } from "vitest-browser-react";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { parseBytes } from "../../../app/engine/format";
import {
  AesInputPanel,
  issueCopy,
  type AesSourceLine,
} from "../../../app/algorithms/aes/ui/AesInputPanel";
import {
  AES_APPENDIX_C_KEYS,
  changeFormat,
  changeKeySize,
  checkKey,
  checkPlaintext,
  differsFromExample,
  keyForSizeChange,
  resetState,
  resolveFieldState,
  stateForExample,
  type AesFieldState,
  type AesMode,
} from "../../../app/algorithms/aes/ui/aesInputState";
import {
  AES_DEFAULT_EXAMPLE,
  AES_EXAMPLES,
  APPENDIX_C_PLAINTEXT_HEX,
} from "../../../app/algorithms/aes/examples";
import type { AesExample } from "../../../app/algorithms/aes/examples";

// Expected values come from FIPS 197 (2001), Appendix B and Appendix C, through the example list.
// None of them is computed by the code under test.

function fromHex(hex: string): Uint8Array {
  const parsed = parseBytes(hex, "hex");
  if (!parsed.ok) throw new Error(`bad hex ${hex}`);
  return parsed.bytes;
}

const AES_DEFAULT_KEY_BYTES = fromHex(AES_DEFAULT_EXAMPLE.keyHex);
const APPENDIX_C_BLOCK_BYTES = fromHex(APPENDIX_C_PLAINTEXT_HEX);

function hexOf(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const B_STATE: AesFieldState = stateForExample(AES_DEFAULT_EXAMPLE, {
  plaintextFormat: "hex",
  keyFormat: "hex",
});

describe("plaintext field", () => {
  it("treats an empty plaintext as valid and 16 zero filler bytes", () => {
    const check = checkPlaintext("", "hex");
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.filler).toBe(16);
    expect(check.block).toHaveLength(16);
    expect(hexOf(check.block)).toBe("00".repeat(16));
  });

  it("gives no filler for a full 16-byte block", () => {
    const check = checkPlaintext("00".repeat(16), "hex");
    expect(check.ok && check.filler).toBe(0);
  });

  it("rejects a 17-byte hex plaintext as too long with the count 17", () => {
    const check = checkPlaintext("00".repeat(17), "hex");
    expect(check).toMatchObject({
      ok: false,
      issue: { reason: "too-long", field: "plaintext", count: 17 },
    });
  });

  it("counts UTF-8 bytes, so one accented letter uses two bytes", () => {
    const check = checkPlaintext("é", "text");
    expect(check.ok && check.bytes.length).toBe(2);
    expect(check.ok && check.filler).toBe(14);
  });

  it("rejects 17 ASCII characters in text as too long, never truncated", () => {
    const check = checkPlaintext("abcdefghijklmnopq", "text");
    expect(check).toMatchObject({
      ok: false,
      issue: { reason: "too-long", count: 17 },
    });
  });

  it("reports an odd number of hex digits with the digit count", () => {
    expect(checkPlaintext("abc", "hex")).toMatchObject({
      ok: false,
      issue: { reason: "odd-hex-digits", count: 3, format: "hex" },
    });
  });

  it("names the character and its 0-based position for invalid hex", () => {
    expect(checkPlaintext("0x3f", "hex")).toMatchObject({
      ok: false,
      issue: { reason: "invalid-hex-char", position: 1, char: "x" },
    });
  });
});

describe("key field", () => {
  it("accepts exactly the key length the size needs", () => {
    expect(checkKey("00".repeat(16), "hex", 128).ok).toBe(true);
    expect(checkKey("00".repeat(24), "hex", 192).ok).toBe(true);
    expect(checkKey("00".repeat(32), "hex", 256).ok).toBe(true);
  });

  it("reports a 15-byte key for AES-128 as key-length, with the count and the required bytes", () => {
    expect(checkKey("00".repeat(15), "hex", 128)).toMatchObject({
      ok: false,
      issue: { reason: "key-length", count: 15, required: 16 },
    });
  });

  it("reports a 24-byte key for AES-128 as key-length, never padded or cut", () => {
    expect(checkKey("00".repeat(24), "hex", 128)).toMatchObject({
      ok: false,
      issue: { reason: "key-length", count: 24, required: 16 },
    });
  });

  it("reports an empty key as key-length with count 0", () => {
    expect(checkKey("", "hex", 128)).toMatchObject({
      ok: false,
      issue: { reason: "key-length", count: 0, required: 16 },
    });
  });
});

describe("resolveFieldState", () => {
  it("keeps the last valid key when the typed key is invalid", () => {
    const { state, result } = resolveFieldState(B_STATE, "key", "00", "hex");
    expect(result.ok).toBe(false);
    expect(state.lastValid).toEqual(B_STATE.lastValid);
  });

  it("makes a valid typed key the last valid key", () => {
    const typed = "11".repeat(16);
    const { state, result } = resolveFieldState(B_STATE, "key", typed, "hex");
    expect(result.ok).toBe(true);
    expect(state.lastValid && hexOf(state.lastValid.keyBytes)).toBe(typed);
  });
});

describe("example and key size", () => {
  it("loads the Appendix C key and block when the example key is switched from 128 to 256", () => {
    const { state, announcement } = changeKeySize(B_STATE, 256);
    expect(state.keySize).toBe(256);
    expect(hexOf(fromHex(state.keyText))).toBe(
      "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f",
    );
    expect(fromHex(state.keyText)).toEqual(AES_APPENDIX_C_KEYS[256]);
    expect(fromHex(state.plaintextText)).toEqual(
      fromHex(APPENDIX_C_PLAINTEXT_HEX),
    );
    expect(state.exampleId).toBe("appendix-c3");
    expect(state.lastValid?.keySize).toBe(256);
    expect(announcement).toBe(
      "Loaded the FIPS 197 Appendix C.3 key for AES-256. The block is the Appendix C.3 block.",
    );
  });

  it("keeps a typed key and a typed block when the key size changes", () => {
    const typedKey = "11".repeat(16);
    const typedBlock = "22".repeat(16);
    const state: AesFieldState = {
      ...B_STATE,
      keyText: typedKey,
      plaintextText: typedBlock,
      exampleId: null,
    };
    const { state: next, announcement } = changeKeySize(state, 256);
    expect(next.keyText).toBe(typedKey);
    expect(next.plaintextText).toBe(typedBlock);
    expect(next.keySize).toBe(256);
    expect(announcement).toBe(
      "Key size is now AES-256. The key needs 32 bytes, and yours has 16.",
    );
    // The 16-byte key does not match AES-256, so the last valid pair stays AES-128.
    expect(next.lastValid).toEqual(state.lastValid);
  });

  it("replaces only the key when the example key is loaded but the block was typed", () => {
    const typedBlock = "22".repeat(16);
    const state: AesFieldState = { ...B_STATE, plaintextText: typedBlock };
    const { state: next, announcement } = changeKeySize(state, 192);
    expect(fromHex(next.keyText)).toEqual(AES_APPENDIX_C_KEYS[192]);
    expect(next.plaintextText).toBe(typedBlock);
    expect(announcement).toBe(
      "Loaded the FIPS 197 Appendix C.2 key for AES-192. Your block is unchanged.",
    );
  });

  it("makes a typed key of the new size the last valid pair", () => {
    const typedKey = "33".repeat(24);
    const state: AesFieldState = {
      ...B_STATE,
      exampleId: null,
      keyText: typedKey,
      keySize: 128,
    };
    const { state: next, announcement } = changeKeySize(state, 192);
    expect(announcement).toBe("Key size is now AES-192.");
    expect(next.keySize).toBe(192);
    expect(next.keyText).toBe(typedKey);
    expect(next.lastValid).toEqual({
      keySize: 192,
      keyBytes: fromHex(typedKey),
    });
  });

  it("does not replace a key that is the example key but was edited", () => {
    const edited = {
      ...B_STATE,
      keyText: "2b7e151628aed2a6abf7158809cf4f3d",
    };
    const change = keyForSizeChange(
      {
        keyText: edited.keyText,
        keyFormat: edited.keyFormat,
        exampleId: edited.exampleId,
        oldSize: 128,
      },
      192,
    );
    expect(change.replaced).toBe(false);
    expect(change.keyText).toBe(edited.keyText);
  });

  it("returns the state for the reset action: Appendix B with AES-128", () => {
    const typed: AesFieldState = {
      ...B_STATE,
      keySize: 256,
      exampleId: null,
      plaintextText: "00",
    };
    const reset = resetState(typed);
    expect(reset.keySize).toBe(128);
    expect(reset.exampleId).toBe("appendix-b");
    expect(fromHex(reset.plaintextText)).toEqual(
      fromHex(AES_DEFAULT_EXAMPLE.plaintextHex),
    );
  });
});

describe("format changes", () => {
  it("shows the same plaintext bytes in base64 with the published spelling", () => {
    const { state, refusal } = changeFormat(B_STATE, "plaintext", "base64");
    expect(refusal).toBeNull();
    expect(state.plaintextFormat).toBe("base64");
    expect(state.plaintextText).toBe("MkP2qIhaMI0xMZii4DcHNA==");
    expect(checkPlaintext(state.plaintextText, "base64")).toMatchObject({
      ok: true,
    });
  });

  it("shows all 128 binary digits of a 16-byte block, grouped by byte", () => {
    const { state } = changeFormat(B_STATE, "plaintext", "binary");
    const digits = state.plaintextText.replace(/ /g, "");
    expect(digits).toHaveLength(128);
    expect(state.plaintextText.split(" ")).toHaveLength(16);
    const check = checkPlaintext(state.plaintextText, "binary");
    expect(check.ok && hexOf(check.bytes)).toBe(
      B_STATE.plaintextText.replace(/ /g, ""),
    );
  });

  it("refuses a switch to text when the bytes are not UTF-8, and keeps the field as it was", () => {
    const { state, refusal } = changeFormat(B_STATE, "plaintext", "text");
    expect(refusal).toEqual({
      reason: "not-utf8",
      field: "plaintext",
      format: "hex",
    });
    expect(state).toBe(B_STATE);
  });

  it("switches plaintext text to hex with the same bytes", () => {
    const text: AesFieldState = {
      ...B_STATE,
      plaintextFormat: "text",
      plaintextText: "ABC",
    };
    const { state, refusal } = changeFormat(text, "plaintext", "hex");
    expect(refusal).toBeNull();
    expect(state.plaintextText).toBe("41 42 43");
    expect(checkPlaintext(state.plaintextText, "hex")).toMatchObject({
      ok: true,
    });
  });

  it("keeps the typed text when the current text has no valid bytes yet", () => {
    const broken: AesFieldState = { ...B_STATE, plaintextText: "abc" };
    const { state, refusal } = changeFormat(broken, "plaintext", "text");
    expect(refusal).toBeNull();
    expect(state.plaintextText).toBe("abc");
    expect(state.plaintextFormat).toBe("text");
  });
});

describe("example identity", () => {
  it("lists Appendix B, C.1, C.2 and C.3 with the Appendix C keys", () => {
    expect(AES_EXAMPLES.map((e) => e.id)).toEqual([
      "appendix-b",
      "appendix-c1",
      "appendix-c2",
      "appendix-c3",
    ]);
    for (const example of AES_EXAMPLES.filter((e) => e.id !== "appendix-b")) {
      expect(fromHex(example.keyHex)).toEqual(
        AES_APPENDIX_C_KEYS[example.keySize],
      );
    }
  });

  it("stays on the example while only the format changes", () => {
    const toBase64 = changeFormat(B_STATE, "plaintext", "base64").state;
    const switched = changeFormat(toBase64, "key", "binary").state;
    expect(switched.keyFormat).toBe("binary");
    expect(differsFromExample(switched, AES_DEFAULT_EXAMPLE)).toBe(false);
    const edited = { ...B_STATE, plaintextText: "00".repeat(16) };
    expect(differsFromExample(edited, AES_DEFAULT_EXAMPLE)).toBe(true);
  });
});

// Waits until the element's text contains the given copy. The copy can end with a sentence the test
// does not need to repeat, such as the "Showing results" line.
async function expectText(locator: Locator, text: string) {
  await expect.poll(() => locator.element().textContent ?? "").toContain(text);
}

// Component tests. The panel is controlled, so a small harness keeps the state the way the page does.
function Harness({
  mode = "encrypt",
  sourceLine = null,
  onExample = () => {},
}: {
  mode?: AesMode;
  sourceLine?: AesSourceLine | null;
  onExample?: (example: AesExample) => void;
}) {
  const [state, setState] = useState<AesFieldState>(() =>
    stateForExample(
      AES_DEFAULT_EXAMPLE,
      { plaintextFormat: "hex", keyFormat: "hex" },
      mode,
    ),
  );
  return (
    <AesInputPanel
      state={state}
      mode={mode}
      onChange={setState}
      onExampleChange={onExample}
      sourceLine={sourceLine}
    />
  );
}

// Groups hex bytes in pairs, the way the panel shows a hex field.
function spacedHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(" ");
}

function plaintextBox() {
  return page.getByRole("textbox", { name: "Plaintext", exact: true });
}

function keyBox() {
  return page.getByRole("textbox", { name: "Key", exact: true });
}

describe("AES input panel", () => {
  it("an empty plaintext is valid and shows that all 16 bytes are filler", async () => {
    await render(<Harness />);
    await plaintextBox().fill("");
    await expectText(
      page.getByTestId("plaintext-count"),
      "Empty input. All 16 bytes are filler.",
    );
    expect(page.getByTestId("plaintext-message").query()).toBeNull();
  });

  it("an odd number of hex digits shows the odd-digit copy with the digit count", async () => {
    await render(<Harness />);
    await plaintextBox().fill("abc");
    await expectText(
      page.getByTestId("plaintext-message"),
      "Hex needs two digits for each byte. This has 3 digits. Add or remove one digit.",
    );
  });

  it("a 17-byte plaintext shows the too-long copy with the ECB mode note and no filler", async () => {
    await render(<Harness />);
    await plaintextBox().fill("00 ".repeat(17).trim());
    await expectText(
      page.getByTestId("plaintext-message"),
      "This is 17 bytes. One block holds 16. Remove 1 byte.",
    );
    await expectText(page.getByTestId("plaintext-message"), "ECB mode");
    await expectText(
      page.getByTestId("plaintext-count"),
      "17 bytes typed. One block holds 16 bytes.",
    );
    expect(document.body.textContent?.includes("filler")).toBe(false);
  });

  it("a binary switch shows all 128 digits of a 16-byte block, grouped by byte", async () => {
    await render(<Harness />);
    await page.getByRole("combobox", { name: "Plaintext format" }).click();
    await page.getByRole("option", { name: "Binary", exact: true }).click();
    const text = (plaintextBox().element() as HTMLTextAreaElement).value;
    expect(text.replace(/ /g, "")).toHaveLength(128);
    expect(text.split(" ")).toHaveLength(16);
    expect(text.split(" ")[0]).toBe("00110010");
  });

  it("switching the plaintext from Hex to Text keeps the same bytes", async () => {
    await render(<Harness />);
    await plaintextBox().fill("41 42 43");
    await page.getByRole("combobox", { name: "Plaintext format" }).click();
    await page
      .getByRole("option", { name: "Text (UTF-8)", exact: true })
      .click();
    expect((plaintextBox().element() as HTMLTextAreaElement).value).toBe("ABC");
    await expectText(
      page.getByTestId("plaintext-count"),
      "3 of 16 bytes typed. 13 filler bytes",
    );
  });

  it("a Text switch that cannot show the example block keeps Hex and says the bytes were not changed", async () => {
    await render(<Harness />);
    await page.getByRole("combobox", { name: "Plaintext format" }).click();
    await page
      .getByRole("option", { name: "Text (UTF-8)", exact: true })
      .click();
    await expectText(
      page.getByTestId("plaintext-message"),
      "These bytes are not valid UTF-8, so Text cannot show them. The field stays in Hex. The bytes were not changed.",
    );
    expect((plaintextBox().element() as HTMLTextAreaElement).value).toBe(
      AES_DEFAULT_EXAMPLE.plaintextHex.replace(/(..)/g, "$1 ").trim(),
    );
  });

  it("a 15-byte key for AES-128 shows the wrong-length copy with 16 bytes and the count 15", async () => {
    await render(<Harness />);
    await keyBox().fill("00 ".repeat(15).trim());
    await expectText(
      page.getByTestId("key-message"),
      "The AES-128 key needs 16 bytes. This key has 15 bytes. Keys are not padded. Add 1 byte.",
    );
  });

  it("a wrong-length key shows the banner and keeps the last valid pair", async () => {
    await render(<Harness />);
    await keyBox().fill("00 ".repeat(15).trim());
    await expectText(
      page.getByTestId("key-banner"),
      "Showing results for AES-128 with the last valid key:",
    );
    await expectText(
      page.getByTestId("key-banner"),
      spacedHex(AES_DEFAULT_KEY_BYTES),
    );
  });

  it("switching the key size with the example key changes the key to the 24-byte Appendix C key", async () => {
    await render(<Harness />);
    await page.getByRole("combobox", { name: "Key size" }).click();
    await page
      .getByRole("option", { name: "AES-192, 12 rounds", exact: true })
      .click();
    expect((keyBox().element() as HTMLInputElement).value).toBe(
      spacedHex(AES_APPENDIX_C_KEYS[192]),
    );
    await expectText(
      page.getByTestId("size-announcement"),
      "Loaded the FIPS 197 Appendix C.2 key for AES-192. The block is the Appendix C.2 block.",
    );
  });

  it("with a typed block, the size switch announces that the block is unchanged", async () => {
    await render(<Harness />);
    await plaintextBox().fill("22 ".repeat(16).trim());
    await page.getByRole("combobox", { name: "Key size" }).click();
    await page
      .getByRole("option", { name: "AES-192, 12 rounds", exact: true })
      .click();
    await expectText(
      page.getByTestId("size-announcement"),
      "Loaded the FIPS 197 Appendix C.2 key for AES-192. Your block is unchanged.",
    );
    expect((plaintextBox().element() as HTMLTextAreaElement).value).toBe(
      "22 ".repeat(16).trim(),
    );
  });

  it("choosing the Appendix C.1 example sets both fields after Replace input", async () => {
    const loaded: string[] = [];
    await render(<Harness onExample={(example) => loaded.push(example.id)} />);
    await page.getByRole("combobox", { name: "Example" }).click();
    await page
      .getByRole("option", {
        name: "FIPS 197 (2001) Appendix C.1, AES-128",
        exact: true,
      })
      .click();
    await expect
      .element(page.getByRole("heading", { name: "Replace input" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Replace input" }).click();
    await expect
      .element(page.getByRole("textbox", { name: "Plaintext", exact: true }))
      .toHaveValue(spacedHex(APPENDIX_C_BLOCK_BYTES));
    expect((keyBox().element() as HTMLInputElement).value).toBe(
      spacedHex(AES_APPENDIX_C_KEYS[128]),
    );
    expect(loaded).toEqual(["appendix-c1"]);
  });

  it("Reset to example asks first when the input differs, and does nothing extra when it does not", async () => {
    await render(<Harness />);
    await page.getByRole("button", { name: "Reset to example" }).click();
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    await plaintextBox().fill("00 ".repeat(16).trim());
    await page.getByRole("button", { name: "Reset to example" }).click();
    await expect
      .element(page.getByRole("heading", { name: "Replace input" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Keep my input" }).click();
    expect((plaintextBox().element() as HTMLTextAreaElement).value).toBe(
      "00 ".repeat(16).trim(),
    );
  });

  it("the source line shows the published-result phrase only when it matches, and never for typed input", async () => {
    const view = await render(
      <Harness
        sourceLine={{
          text: "Source: FIPS 197, Appendix B.",
          matches: true,
        }}
      />,
    );
    await expectText(
      page.getByTestId("aes-source"),
      "Source: FIPS 197, Appendix B. Matches the published result.",
    );
    await view.unmount();

    await render(
      <Harness
        sourceLine={{ text: "Source: FIPS 197, Appendix B.", matches: false }}
      />,
    );
    await expectText(
      page.getByTestId("aes-source"),
      "Source: FIPS 197, Appendix B.",
    );
    expect(
      (page.getByTestId("aes-source").element() as HTMLElement).textContent,
    ).not.toContain("Matches the published result.");
  });
});

// Decrypt, typed-key announcements, the surrogate copy and the layout at five widths.
// The Example select trigger. Its accessible name is the select name, and its text is the value shown.
function exampleTrigger(): HTMLElement {
  const trigger = document.querySelector<HTMLElement>(
    'button[aria-label="Example"]',
  );
  if (trigger === null) {
    throw new Error("the Example select is not rendered");
  }
  return trigger;
}

describe("AES input panel, example select, invalid borders and source line", () => {
  it("the Example select shows the loaded example, then Custom input once the input differs", async () => {
    await render(<Harness />);
    await expect
      .poll(() => exampleTrigger().textContent ?? "")
      .toContain("FIPS 197 Appendix B, AES-128 (default)");
    await plaintextBox().fill("3243f6a8885a308d313198a2e0370735");
    await expect
      .poll(() => exampleTrigger().textContent ?? "")
      .toContain("Custom input");
  });

  it("an invalid plaintext field has the same 2px danger border as an invalid key", async () => {
    await render(<Harness />);
    await plaintextBox().fill("abc");
    const field = plaintextBox().element() as HTMLElement;
    expect(field.classList.contains("text-field--invalid")).toBe(true);
    expect(getComputedStyle(field).borderTopWidth).toBe("2px");

    await keyBox().fill("00 11");
    const key = keyBox().element() as HTMLElement;
    expect(getComputedStyle(key).borderTopWidth).toBe("2px");
  });

  it("the source line is hidden while a field is invalid or the input is not the example", async () => {
    await render(
      <Harness
        sourceLine={{
          text: "Source: FIPS 197, Appendix B.",
          matches: true,
        }}
      />,
    );
    await expectText(
      page.getByTestId("aes-source"),
      "Matches the published result.",
    );

    await plaintextBox().fill("abc");
    await expect
      .poll(() => document.querySelector('[data-testid="aes-source"]'))
      .toBeNull();

    await plaintextBox().fill("00112233445566778899aabbccddeeff");
    await expect
      .poll(() => document.querySelector('[data-testid="aes-source"]'))
      .toBeNull();
  });
});

describe("Decrypt and announcements (pure rules)", () => {
  it("refuses a Decrypt block that is not exactly 16 bytes, and never fills it", () => {
    expect(checkPlaintext("", "hex", "decrypt")).toMatchObject({
      ok: false,
      issue: { reason: "block-length", count: 0, field: "plaintext" },
    });
    expect(checkPlaintext("00".repeat(15), "hex", "decrypt")).toMatchObject({
      ok: false,
      issue: { reason: "block-length", count: 15 },
    });
    expect(checkPlaintext("00".repeat(17), "hex", "decrypt")).toMatchObject({
      ok: false,
      issue: { reason: "block-length", count: 17 },
    });
    const full = checkPlaintext("00".repeat(16), "hex", "decrypt");
    expect(full.ok && full.filler).toBe(0);
  });

  it("loads the published ciphertext of the example into the Decrypt field", () => {
    const state = stateForExample(
      AES_DEFAULT_EXAMPLE,
      { plaintextFormat: "hex", keyFormat: "hex" },
      "decrypt",
    );
    expect(fromHex(state.plaintextText)).toEqual(
      fromHex(AES_DEFAULT_EXAMPLE.ciphertextHex),
    );
    expect(differsFromExample(state, AES_DEFAULT_EXAMPLE, "decrypt")).toBe(
      false,
    );
  });

  it("replaces a Decrypt example block with the Appendix C ciphertext for the new size", () => {
    const state = stateForExample(
      AES_DEFAULT_EXAMPLE,
      { plaintextFormat: "hex", keyFormat: "hex" },
      "decrypt",
    );
    const { state: next, announcement } = changeKeySize(state, 256, "decrypt");
    expect(fromHex(next.plaintextText)).toEqual(
      fromHex("8ea2b7ca516745bfeafc49904b496089"),
    );
    expect(announcement).toBe(
      "Loaded the FIPS 197 Appendix C.3 key for AES-256. The block is the Appendix C.3 block.",
    );
  });

  it("announces only the size when a typed key already fits, and the lengths when it does not", () => {
    const base = stateForExample(AES_DEFAULT_EXAMPLE, {
      plaintextFormat: "hex",
      keyFormat: "hex",
    });
    const typedFit = { ...base, exampleId: null, keyText: "33".repeat(24) };
    expect(changeKeySize(typedFit, 192).announcement).toBe(
      "Key size is now AES-192.",
    );
    const typedShort = { ...base, exampleId: null, keyText: "33".repeat(15) };
    expect(changeKeySize(typedShort, 192).announcement).toBe(
      "Key size is now AES-192. The key needs 24 bytes, and yours has 15.",
    );
    const unreadable = { ...base, exampleId: null, keyText: "zz" };
    expect(changeKeySize(unreadable, 192).announcement).toBe(
      "Key size is now AES-192. The key needs 24 bytes, and yours cannot be read yet.",
    );
  });

  it("gives the plain surrogate message with the position", () => {
    const state = stateForExample(AES_DEFAULT_EXAMPLE, {
      plaintextFormat: "hex",
      keyFormat: "hex",
    });
    expect(
      issueCopy(
        { reason: "not-utf8", field: "plaintext", format: "text", position: 4 },
        state,
      ),
    ).toBe(
      "The character at position 4 is incomplete and cannot be stored as text. Delete it and type it again.",
    );
  });
});

describe("AES input panel, Decrypt and layout", () => {
  it("Decrypt labels the field Ciphertext, with the triangle marker and the cipher role", async () => {
    await render(<Harness mode="decrypt" />);
    await expect
      .element(page.getByRole("textbox", { name: "Ciphertext", exact: true }))
      .toBeVisible();
    const label = document.querySelector('label[for="aes-plaintext"]');
    expect(label?.classList.contains("role-cipher-text")).toBe(true);
    expect(label?.querySelector("polygon")?.getAttribute("points")).toBe(
      "6,1 11,11 1,11",
    );
    await expect
      .element(page.getByRole("combobox", { name: "Ciphertext format" }))
      .toBeVisible();
  });

  it("Decrypt refuses a 15-byte block with the copy, and leaves the typed bytes as they are", async () => {
    await render(<Harness mode="decrypt" />);
    const typed = "00 ".repeat(15).trim();
    await page
      .getByRole("textbox", { name: "Ciphertext", exact: true })
      .fill(typed);
    await expectText(
      page.getByTestId("plaintext-message"),
      "Ciphertext must be exactly 16 bytes. This has 15 bytes.",
    );
    await expectText(
      page.getByTestId("plaintext-count"),
      "15 bytes typed. One block holds 16 bytes.",
    );
    expect(
      (
        page
          .getByRole("textbox", { name: "Ciphertext", exact: true })
          .element() as HTMLTextAreaElement
      ).value,
    ).toBe(typed);
  });

  it("Decrypt example choice puts the published ciphertext in the field after Replace input", async () => {
    await render(<Harness mode="decrypt" />);
    await page.getByRole("combobox", { name: "Example" }).click();
    await page
      .getByRole("option", {
        name: "FIPS 197 (2001) Appendix C.1, AES-128",
        exact: true,
      })
      .click();
    await page.getByRole("button", { name: "Replace input" }).click();
    await expectValue(
      page.getByRole("textbox", { name: "Ciphertext", exact: true }),
      spacedHex(fromHex("69c4e0d86a7b0430d8cdb78070b4c55a")),
    );
  });

  it("a typed key that does not fit the new size announces the lengths", async () => {
    await render(<Harness />);
    await keyBox().fill("00 ".repeat(15).trim());
    await page.getByRole("combobox", { name: "Key size" }).click();
    await page
      .getByRole("option", { name: "AES-192, 12 rounds", exact: true })
      .click();
    await expectText(
      page.getByTestId("size-announcement"),
      "Key size is now AES-192. The key needs 24 bytes, and yours has 15.",
    );
  });

  it("a typed key that fits the new size announces only the first sentence", async () => {
    await render(<Harness />);
    await keyBox().fill("00 ".repeat(24).trim());
    await page.getByRole("combobox", { name: "Key size" }).click();
    await page
      .getByRole("option", { name: "AES-192, 12 rounds", exact: true })
      .click();
    await expectText(
      page.getByTestId("size-announcement"),
      "Key size is now AES-192.",
    );
    expect(
      (page.getByTestId("size-announcement").element() as HTMLElement)
        .textContent,
    ).toBe("Key size is now AES-192.");
  });

  it("nothing scrolls sideways at 320, 375, 768, 1024 and 1280 px, with a banner and an error showing", async () => {
    await render(<Harness />);
    // A key of 40 bytes is the wrong length, so the banner and a long message show.
    await keyBox().fill("00 ".repeat(40).trim());
    await plaintextBox().fill("abc");
    try {
      for (const width of [320, 375, 768, 1024, 1280]) {
        await page.viewport(width, 900);
        await nextFrames();
        expect(window.innerWidth).toBe(width);
        const doc = document.documentElement;
        expect(doc.scrollWidth, `document at ${width}px`).toBeLessThanOrEqual(
          doc.clientWidth,
        );
        const panel = document.querySelector("section.aes-input");
        if (!(panel instanceof HTMLElement)) {
          throw new Error("The AES input panel is not rendered");
        }
        const panelRight = panel.getBoundingClientRect().right;
        for (const element of Array.from(
          panel.querySelectorAll<HTMLElement>("*"),
        )) {
          const rect = element.getBoundingClientRect();
          if (rect.width === 0) continue;
          expect(
            rect.right,
            `${element.tagName}.${element.className} at ${width}px`,
          ).toBeLessThanOrEqual(panelRight + 0.5);
        }
      }
    } finally {
      await page.viewport(1280, 900);
    }
  });
});

// Lets the browser lay out the page after a resize before it is measured.
function nextFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 40));
  });
}

async function expectValue(locator: Locator, value: string) {
  await expect
    .poll(() => (locator.element() as HTMLTextAreaElement).value)
    .toBe(value);
}
