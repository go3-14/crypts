import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import {
  KeySchedule,
  type KeyJumpRequest,
  type KeySchedulePlayerKeySize,
} from "../../../app/algorithms/aes/ui/KeySchedule";

// FIPS 197 Appendix B key. Its round key 1 words are a0fafe17 88542cb1 23a33939 2a6c7605.
const APPENDIX_B_KEY = Uint8Array.from([
  0x2b, 0x7e, 0x15, 0x16, 0x28, 0xae, 0xd2, 0xa6, 0xab, 0xf7, 0x15, 0x88, 0x09,
  0xcf, 0x4f, 0x3c,
]);
const KEY_256 = Uint8Array.from({ length: 32 }, (_, i) => i);

const WIDTHS = [320, 375, 768, 1024, 1280] as const;

interface Props {
  keyBytes?: Uint8Array;
  keySize?: KeySchedulePlayerKeySize;
  direction?: "encrypt" | "decrypt";
  jumpRequest?: KeyJumpRequest | null;
}

function view(props: Props = {}) {
  const keySize = props.keySize ?? 128;
  return (
    <div style={{ padding: 16, boxSizing: "border-box" }}>
      <KeySchedule
        keyBytes={props.keyBytes ?? APPENDIX_B_KEY}
        keySize={keySize}
        direction={props.direction ?? "encrypt"}
        jumpRequest={props.jumpRequest}
      />
    </div>
  );
}

// Lets the browser apply a viewport change and lay the page out again.
async function settle(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

function element<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`no element for ${selector}`);
  }
  return found;
}

function header(): string[] {
  return Array.from(
    document.querySelectorAll(".key-schedule .player-header span"),
    (span) => span.textContent ?? "",
  );
}

function counter(): string {
  return header()[1] ?? "";
}

function button(label: string): HTMLButtonElement {
  return element<HTMLButtonElement>(
    `.key-schedule button[aria-label="${label}"]`,
  );
}

// The chip for a round key by its name. The current chip adds ", current" to its name, which is left out.
function chip(name: string): HTMLButtonElement {
  const found = chipsOf().find(
    (candidate) =>
      (candidate.getAttribute("aria-label") ?? "").replace(/, current$/, "") ===
      name,
  );
  if (found === undefined) {
    throw new Error(`no chip named ${name}`);
  }
  return found;
}

function pictureRows(): { label: string; value: string; extra: string }[] {
  return Array.from(
    document.querySelectorAll(".key-picture .key-row"),
    (row) => ({
      label: row.querySelector(".key-row__label")?.textContent ?? "",
      value: row.querySelector(".key-row__value")?.textContent ?? "",
      extra: row.querySelector(".key-row__extra")?.textContent ?? "",
    }),
  );
}

function groupTitles(): string[] {
  return Array.from(
    document.querySelectorAll(".key-group__title"),
    (title) => title.textContent ?? "",
  );
}

function moreLine(): string {
  return element(".key-groups__more").textContent ?? "";
}

// The step moves are the transport buttons, so a test uses the player the way a learner does.
async function stepForward(times: number): Promise<void> {
  for (let i = 0; i < times; i++) {
    button("Step forward").click();
  }
  await settle();
}

describe("key schedule player", () => {
  test("names the key and shows the start step of AES-128 with 40 steps", async () => {
    await render(view());
    expect(header()).toEqual(["Key schedule, AES-128", "Step 0 of 40"]);
  });

  test("shows the cipher key words in the key role at the start", async () => {
    await render(view());
    const words = Array.from(
      document.querySelectorAll(
        'section[aria-label="Cipher key words"] .key-row',
      ),
    ).map((row) => row.querySelector(".key-row__value")?.textContent ?? "");
    expect(words).toEqual([
      "2b 7e 15 16",
      "28 ae d2 a6",
      "ab f7 15 88",
      "09 cf 4f 3c",
    ]);
    expect(
      document.querySelectorAll(
        'section[aria-label="Cipher key words"] .key-row--key',
      ),
    ).toHaveLength(4);
  });

  test("shows the arithmetic of word 4 at step 1 with the FIPS 197 values", async () => {
    await render(view({ jumpRequest: { round: 1, nonce: 1 } }));
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 1 of 40");
    });
    const rows = pictureRows();
    expect(rows.map((row) => row.label)).toEqual([
      "w3",
      "RotWord",
      "SubWord",
      "XOR Rcon",
      "w0",
      "w4",
    ]);
    expect(rows.map((row) => row.value)).toEqual([
      "09 cf 4f 3c",
      "cf 4f 3c 09",
      "8a 84 eb 01",
      "8b 84 eb 01",
      "2b 7e 15 16",
      "a0 fa fe 17",
    ]);
    expect(rows[3]?.extra).toBe("Rcon[1] = 01");
    expect(element(".key-picture__title").textContent).toBe(
      "Word w4 = w0 XOR temp",
    );
  });

  test("shows an ordinary word as one XOR with three rows", async () => {
    await render(view({ jumpRequest: { round: 1, nonce: 1 } }));
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 1 of 40");
    });
    await stepForward(1);
    expect(counter()).toBe("Step 2 of 40");
    const rows = pictureRows();
    expect(rows.map((row) => row.label)).toEqual(["temp = w4", "w1", "w5"]);
    expect(rows.map((row) => row.value)).toEqual([
      "a0 fa fe 17",
      "28 ae d2 a6",
      "88 54 2c b1",
    ]);
    expect(element(".key-picture__formula").textContent).toBe("temp = w4");
    expect(element(".key-picture").textContent).not.toContain("RotWord");
  });

  test("groups the words by round key and sums up the round keys to come", async () => {
    await render(view());
    expect(groupTitles()).toEqual(["Round key 0: words 0 to 3, complete"]);
    expect(moreLine()).toBe("10 more round keys to come");
    expect(element(".key-group--current").textContent).toContain(
      "Round key 0 is the first four words of the cipher key",
    );
  });

  test("shows the group being built with its pending words, then the complete round key", async () => {
    await render(view({ jumpRequest: { round: 1, nonce: 1 } }));
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 1 of 40");
    });
    expect(groupTitles()).toEqual([
      "Round key 0: words 0 to 3, complete",
      "Round key 1: words 4 to 7, being built",
    ]);
    expect(moreLine()).toBe("9 more round keys to come");
    const current = element(".key-group--current");
    const items = Array.from(
      current.querySelectorAll(".words-view__item"),
      (item) => ({
        index: item.querySelector(".words-view__index")?.textContent ?? "",
        value: item.querySelector(".words-view__value")?.textContent ?? "",
      }),
    );
    expect(items).toEqual([
      { index: "4", value: "a0fafe17" },
      { index: "5", value: "not yet computed" },
      { index: "6", value: "not yet computed" },
      { index: "7", value: "not yet computed" },
    ]);
    // Step 4 is word 7, the last word of round key 1.
    await stepForward(3);
    expect(counter()).toBe("Step 4 of 40");
    expect(element(".key-group--current .key-group__words").textContent).toBe(
      "Words of round key 1: a0fafe17 88542cb1 23a33939 2a6c7605",
    );
    expect(
      element(".key-group--current .key-group__sentence").textContent,
    ).toBe("Round key 1 is used by AddRoundKey in round 1.");
  });

  test("shows every round key at the end, with none to come", async () => {
    await render(view());
    button("Go to end").click();
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 40 of 40");
    });
    expect(moreLine()).toBe("All round keys are computed.");
    // Only the group before the one being built and the one being built are open. The rest sit in a
    // closed Collapsible, so the view does not grow with every step.
    expect(groupTitles()).toEqual([
      "Round key 9: words 36 to 39, complete",
      "Round key 10: words 40 to 43, complete",
    ]);
    const trigger = element<HTMLButtonElement>(".key-earlier__trigger");
    expect(trigger.textContent).toBe("Show round keys 0 to 8");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    trigger.click();
    await vi.waitFor(() => {
      expect(groupTitles()).toHaveLength(11);
    });
    expect(groupTitles().at(-1)).toBe("Round key 10: words 40 to 43, complete");
  });

  test("gives AES-256 a 52-step counter and 13 round keys to come at the start", async () => {
    await render(view({ keyBytes: KEY_256, keySize: 256 }));
    expect(header()).toEqual(["Key schedule, AES-256", "Step 0 of 52"]);
    expect(moreLine()).toBe("13 more round keys to come");
    expect(chipsOf()).toHaveLength(15);
  });

  test("shows AES-256 word 12 as SubWord alone, with no RotWord and no Rcon", async () => {
    await render(
      view({
        keyBytes: KEY_256,
        keySize: 256,
        jumpRequest: { round: 3, nonce: 1 },
      }),
    );
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 5 of 52");
    });
    expect(element(".key-picture__title").textContent).toBe(
      "Word w12 = w4 XOR temp",
    );
    expect(element(".key-picture__formula").textContent).toBe(
      "temp = SubWord(w11)",
    );
    const labels = pictureRows().map((row) => row.label);
    expect(labels).toContain("SubWord");
    expect(labels).not.toContain("RotWord");
    expect(labels).not.toContain("XOR Rcon");
  });

  test("lands the AES-256 round key 1 chip on step 0, where its words are key words", async () => {
    await render(view({ keyBytes: KEY_256, keySize: 256 }));
    button("Go to end").click();
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 52 of 52");
    });
    chip("Round key 1").click();
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 0 of 52");
    });
    // Step 0 is still in round key 0 by segment, so round key 1 is not the one being built. Its
    // words are key words, which are all computed, so it is complete.
    expect(groupTitles()[1]).toBe("Round key 1: words 4 to 7, complete");
  });

  test("moves to the first word of a requested round key once per request", async () => {
    const screen = await render(view({ jumpRequest: { round: 2, nonce: 1 } }));
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 5 of 40");
    });
    chip("Round key 0").click();
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 0 of 40");
    });
    // The same request, as a new object with the same nonce, does not jump again.
    await screen.rerender(view({ jumpRequest: { round: 2, nonce: 1 } }));
    await settle();
    expect(counter()).toBe("Step 0 of 40");
    // A new nonce is a new request.
    await screen.rerender(view({ jumpRequest: { round: 2, nonce: 2 } }));
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 5 of 40");
    });
  });

  test("shows the decrypt note only in decrypt", async () => {
    await render(view({ direction: "decrypt" }));
    expect(element(".key-schedule__note").textContent).toBe(
      "Decryption uses round keys from 10 down to 0.",
    );
  });

  test("shows no decrypt note in encrypt", async () => {
    await render(view({ direction: "encrypt" }));
    expect(document.querySelector(".key-schedule__note")).toBeNull();
  });

  test("renders no pseudocode, because its listing is empty", async () => {
    await render(view());
    expect(document.querySelector(".pseudocode")).toBeNull();
  });
});

function chipsOf(): HTMLButtonElement[] {
  return Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      ".key-schedule .round-strip-chip",
    ),
  );
}

describe("key schedule earlier round keys", () => {
  test("shows the group being built and the one before it, and the earlier ones only when opened", async () => {
    await render(view());
    await stepForward(8);
    expect(counter()).toBe("Step 8 of 40");
    expect(groupTitles()).toEqual([
      "Round key 1: words 4 to 7, complete",
      "Round key 2: words 8 to 11, complete",
    ]);
    const trigger = element<HTMLButtonElement>(".key-earlier__trigger");
    expect(trigger.textContent).toBe("Show round key 0");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  test("keeps the open state of the earlier round keys while stepping", async () => {
    await render(view());
    button("Go to end").click();
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 40 of 40");
    });
    const trigger = element<HTMLButtonElement>(".key-earlier__trigger");
    trigger.click();
    await vi.waitFor(() => {
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
    });
    button("Step back").click();
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 39 of 40");
    });
    expect(
      element<HTMLButtonElement>(".key-earlier__trigger").getAttribute(
        "aria-expanded",
      ),
    ).toBe("true");
  });

  test("at 320px the transport stays about the same height from AES-128 step 8 to step 40, for words of the same kind", async () => {
    await page.viewport(320, 900);
    await render(view());
    await stepForward(8);
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 8 of 40");
    });
    // Step 8 is word 11 and step 40 is word 43. Both are ordinary words, so the picture has three rows.
    expect(element(".key-picture__formula").textContent).toBe("temp = w10");
    const player = element(".key-schedule .player");
    const transport = element(".key-schedule .transport");
    const groupHeight = element(
      ".key-schedule .key-group--current",
    ).getBoundingClientRect().height;
    const offsetAt8 =
      transport.getBoundingClientRect().top -
      player.getBoundingClientRect().top;

    button("Go to end").click();
    await vi.waitFor(() => {
      expect(counter()).toBe("Step 40 of 40");
    });
    await settle();
    expect(element(".key-picture__formula").textContent).toBe("temp = w42");
    const offsetAt40 =
      transport.getBoundingClientRect().top -
      player.getBoundingClientRect().top;

    expect(groupHeight).toBeGreaterThan(0);
    expect(Math.abs(offsetAt40 - offsetAt8)).toBeLessThan(groupHeight);
    expect(
      element<HTMLButtonElement>(".key-earlier__trigger").getAttribute(
        "aria-expanded",
      ),
    ).toBe("false");
  });
});

describe("key schedule layout", () => {
  test("renders 11 round key chips for AES-128", async () => {
    await render(view());
    expect(chipsOf()).toHaveLength(11);
  });

  test("the word list has two words per row on phone", async () => {
    await page.viewport(375, 900);
    await render(view({ jumpRequest: { round: 1, nonce: 1 } }));
    await settle();
    const first = element(".key-group--current .words-view__item");
    const second = element(
      ".key-group--current .words-view__item:nth-child(2)",
    );
    expect(Math.round(first.getBoundingClientRect().top)).toBe(
      Math.round(second.getBoundingClientRect().top),
    );
  });

  for (const width of WIDTHS) {
    test(`at ${width}px AES-256 nothing scrolls sideways`, async () => {
      await page.viewport(width, 900);
      await render(view({ keyBytes: KEY_256, keySize: 256 }));
      await settle();
      const root = document.documentElement;
      expect(root.scrollWidth, "page scroll width").toBeLessThanOrEqual(
        root.clientWidth,
      );
      const player = element(".key-schedule");
      expect(
        player.scrollWidth,
        "key schedule scroll width",
      ).toBeLessThanOrEqual(player.clientWidth);
    });
  }

  test("at 320px the strip shows a cue on the side with hidden round keys", async () => {
    await page.viewport(320, 900);
    await render(view({ keyBytes: KEY_256, keySize: 256 }));
    await settle();
    const frame = element<HTMLElement>(".key-schedule .round-strip__frame");
    await vi.waitFor(() => {
      expect(frame.dataset.moreRight).toBe("true");
    });
    expect(frame.dataset.moreLeft).toBe("false");
    const cue = element<HTMLElement>(".key-schedule .round-strip__cue--right");
    expect(getComputedStyle(cue).display).toBe("flex");
    button("Go to end").click();
    await vi.waitFor(() => {
      expect(frame.dataset.moreLeft).toBe("true");
    });
    expect(frame.dataset.moreRight).toBe("false");
  });

  test("at 1280px AES-128 fits, so no cue shows", async () => {
    await page.viewport(1280, 900);
    await render(view());
    await settle();
    const frame = element<HTMLElement>(".key-schedule .round-strip__frame");
    await vi.waitFor(() => {
      expect(frame.dataset.moreRight).toBe("false");
    });
    expect(frame.dataset.moreLeft).toBe("false");
  });
});
