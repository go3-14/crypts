import { expect, test } from "vitest";
import { characterName } from "../../app/trace/cellText";
import { buildAffineTrace } from "../../app/algorithms/affine/trace";
import { buildCaesarTrace } from "../../app/algorithms/caesar/trace";

test("a character with no visible form is named in words, and any other is shown as it is", () => {
  expect(characterName(" ")).toBe("A space");
  expect(characterName("\u00a0")).toBe("A space");
  expect(characterName("\n")).toBe("A line break");
  expect(characterName("\t")).toBe("A tab");
  expect(characterName(",")).toBe(",");
  expect(characterName("5")).toBe("5");
});

test("stepping onto a space says so, instead of opening the sentence with a blank", () => {
  const caesar = buildCaesarTrace({ mode: "encrypt", text: "a b", shift: 3 });
  const affine = buildAffineTrace({ mode: "encrypt", text: "a b", a: 5, b: 8 });
  for (const trace of [caesar, affine]) {
    const notes = Array.from(
      { length: trace.length },
      (_, i) => trace.at(i).note,
    );
    expect(
      notes.some((note) => note.startsWith("A space is not a letter")),
    ).toBe(true);
  }
});
