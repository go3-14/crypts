import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { Avalanche } from "../../../app/algorithms/aes/ui/Avalanche";

// The published FIPS 197 vectors: Appendix B for AES-128, and Appendix C.2 for AES-192.
function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

const B_KEY = fromHex("2b7e151628aed2a6abf7158809cf4f3c");
const B_BLOCK = fromHex("3243f6a8885a308d313198a2e0370734");
const C2_KEY = fromHex("000102030405060708090a0b0c0d0e0f1011121314151617");
const C_BLOCK = fromHex("00112233445566778899aabbccddeeff");

function bodyText(): string {
  return document.body.textContent ?? "";
}

// Waits until the page shows the text, since the view updates after each interaction.
async function expectText(text: string): Promise<void> {
  await vi.waitFor(() => {
    expect(bodyText()).toContain(text);
  });
}

function button(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (candidate) => candidate.textContent === label,
  );
  if (found === undefined) {
    throw new Error(`no button named ${label}`);
  }
  return found;
}

function bitInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>(
    'input[aria-label="Bit"]',
  );
  if (input === null) {
    throw new Error("no Bit number field");
  }
  return input;
}

function statusText(): string {
  return document.querySelector('[role="status"]')?.textContent ?? "";
}

test("the default flip is input bit 0 and changes one bit at round 0", async () => {
  await render(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />);
  await expectText("Round 0 changes 1 bit");
  expect(bodyText()).not.toContain("Round 0 changes 0 bits");
  expect(bodyText()).toContain(
    "Round 0 changes exactly one bit: the flipped bit, because round 0 is only an XOR.",
  );
  expect(bitInput().value).toBe("0");
});

test("the polite region names the flip and the real count", async () => {
  await render(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />);
  await vi.waitFor(() => {
    expect(statusText()).toBe(
      "Flipped input bit 0. 1 of 128 bits changed after round 0.",
    );
  });
});

test("a key flip at bit 128 with a 24-byte key changes no bits at round 0", async () => {
  await render(<Avalanche cipherKey={C2_KEY} block={C_BLOCK} keySize={192} />);
  button("Key").click();
  await expectText("Round 0 changes 1 bit");
  await userEvent.fill(bitInput(), "128");
  await expectText("Round 0 changes 0 bits");
  expect(bodyText()).toContain(
    "Round 0 changes no bits: this key bit is not part of round key 0.",
  );
  await vi.waitFor(() => {
    expect(statusText()).toBe(
      "Flipped key bit 128. 0 of 128 bits changed after round 0.",
    );
  });
});

test("the caption and the not-proof sentence are visible", async () => {
  await render(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />);
  expect(bodyText()).toContain(
    "Measured for this input and this flip. Structure (could affect) is a separate view.",
  );
  expect(bodyText()).toContain("Good diffusion is not proof of security.");
});

test("the table alternative lists every round for AES-128", async () => {
  await render(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />);
  await vi.waitFor(() => {
    expect(document.querySelectorAll("table tbody tr")).toHaveLength(11);
  });
});

test("the round grids carry their counts out of 128", async () => {
  await render(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />);
  // The round selectors are the only gridcells that carry the round class, so the bit cells
  // inside each small picture are not counted here.
  await vi.waitFor(() => {
    expect(document.querySelectorAll(".avalanche__round")).toHaveLength(11);
  });
  expect(bodyText()).toContain("1 of 128");
});

test("the bit field clamps an entry past the input range to 127", async () => {
  await render(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />);
  await userEvent.fill(bitInput(), "200");
  bitInput().blur();
  await vi.waitFor(() => {
    expect(bitInput().value).toBe("127");
  });
  await vi.waitFor(() => {
    expect(statusText()).toBe(
      "Flipped input bit 127. 1 of 128 bits changed after round 0.",
    );
  });
});
