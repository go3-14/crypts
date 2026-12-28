// The Autokey key stream picture and the "What it leaks" body (plan 04-26). The picture and the panels
// always use the working example, and the break text never appears in the leak body.
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { AutokeyLeak } from "../../app/algorithms/autokey/leak/AutokeyLeak";
import { AUTOKEY_EXAMPLE } from "../../app/algorithms/autokey/examples";
import { KeyStreamPicture } from "../../app/algorithms/autokey/ui/KeyStreamPicture";
import { buildAutokeyTrace } from "../../app/algorithms/autokey/trace";
import type { Step } from "../../app/trace/types";

const KEY_STREAM_NAME =
  "Key stream, 302 letters: primer LEMON, then plaintext letters";

// The trace for the working example with LEMON. Step 0 is the start, and step p is position p.
const trace = buildAutokeyTrace({
  text: AUTOKEY_EXAMPLE.plaintext,
  primer: AUTOKEY_EXAMPLE.primer,
});

function stepAt(position: number): Step {
  if (position < 0 || position >= trace.length) {
    throw new Error(`no step ${position}`);
  }
  return trace.at(position);
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

describe("key stream picture", () => {
  test("names the picture and labels the three rows", async () => {
    await render(
      <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />,
    );
    await expect
      .element(page.getByRole("group", { name: KEY_STREAM_NAME }))
      .toBeVisible();
    for (const label of ["Key", "Plaintext", "Ciphertext"]) {
      await expect
        .element(page.getByText(label, { exact: true }).first())
        .toBeVisible();
    }
    expect(bodyText()).toContain("primer");
    expect(bodyText()).toContain("from plaintext");
  });

  test("shows the caption, and the decrypt line only in decrypt mode", async () => {
    const { unmount } = await render(
      <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />,
    );
    expect(bodyText()).toContain(
      "The key row is the primer, then the plaintext itself. Each line shows the plaintext letter that became the key letter.",
    );
    expect(bodyText()).not.toContain(
      "In decryption each recovered letter joins the key, so the key grows as you read.",
    );
    await unmount();
    await render(
      <KeyStreamPicture step={stepAt(10)} mode="decrypt" primer="LEMON" />,
    );
    await expect
      .element(
        page.getByText(
          "In decryption each recovered letter joins the key, so the key grows as you read.",
        ),
      )
      .toBeVisible();
  });

  test("links the first derived key letter to plaintext letter 1", async () => {
    // Position 6 is the first letter after the five-letter primer, so its key letter is plaintext letter 1.
    await render(
      <KeyStreamPicture step={stepAt(6)} mode="encrypt" primer="LEMON" />,
    );
    expect(document.querySelectorAll(".kp-link")).toHaveLength(1);
    expect(bodyText()).toContain("key letter 6, the plaintext letter 1");
    const line = document.querySelector<SVGLineElement>(".kp-link");
    expect(line).not.toBeNull();
    expect(getComputedStyle(line!).animationDuration).toBe("0.2s");
  });

  test("draws no link line for a primer letter", async () => {
    await render(
      <KeyStreamPicture step={stepAt(3)} mode="encrypt" primer="LEMON" />,
    );
    expect(document.querySelectorAll(".kp-link")).toHaveLength(0);
  });
});

describe("What it leaks body", () => {
  test("shows the summary, the two panel headings and the two result sentences", async () => {
    await render(<AutokeyLeak />);
    expect(bodyText()).toContain(
      "Autokey's key comes from the message, so the key repeats only where the message repeats. The repeat test looks for those repeats, and on Autokey it finds very few.",
    );
    await expect
      .element(page.getByRole("heading", { name: "Vigenère, key LEMON" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("heading", { name: "Autokey, primer LEMON" }))
      .toBeVisible();
    await expect
      .element(
        page.getByText("The repeats point to key length 5.", { exact: true }),
      )
      .toBeVisible();
    await expect
      .element(
        page.getByText("The repeats do not point to one key length.", {
          exact: true,
        }),
      )
      .toBeVisible();
  });

  test("shows the caption, the example note and the limits", async () => {
    await render(<AutokeyLeak />);
    expect(bodyText()).toContain(
      "Kasiski counts the distances between repeated letter sequences. For a repeating key, the distances share the key length as a factor. Autokey's key includes the plaintext, so its repeats are rare and their distances rarely share one factor.",
    );
    expect(bodyText()).toContain(
      "The same keyword and the same text are used on both sides. Only the cipher differs. In this text the Vigenère panel finds the key length, and the Autokey panel does not.",
    );
    expect(bodyText()).toContain(
      "This test failed on one text. Kasiski can also fail on short Vigenère text. A test that finds nothing is not proof of a long key.",
    );
  });

  test("never shows text from the break passage", async () => {
    await render(<AutokeyLeak />);
    expect(bodyText()).not.toContain("Elizabeth");
    expect(bodyText()).not.toContain("SISTER");
  });
});
