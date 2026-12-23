import { describe, expect, test } from "vitest";
import {
  cutEncrypt,
  roundKeys128,
} from "../../../app/algorithms/aes/attacks/cut";
import {
  squareAttack,
  type SquareByteCheck,
  type SquareOracle,
} from "../../../app/algorithms/aes/attacks/square";
import {
  chanceLines,
  hexByte,
  recoveredByte,
  stayingGuess,
  timeLabel,
} from "../../../app/algorithms/aes/ui/workedGuesses";
import { invSubByte } from "../../../app/engine/aes";
import type { AttackRun } from "../../../app/attacks/types";
import type { SquareResult } from "../../../app/algorithms/aes/attacks/square";

const APPENDIX_B_KEY = "2b7e151628aed2a6abf7158809cf4f3c";
const SET_SIZE = 256;

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return out;
}

function drive(run: AttackRun<SquareResult>): SquareResult {
  for (;;) {
    const step = run.next();
    if (step.done) return step.value;
  }
}

// The answers of the cut to the first set of 256 plaintexts, recorded from the attack's own queries.
function setOneAnswers(seed: number): {
  result: SquareResult;
  answers: Uint8Array[];
} {
  const key = fromHex(APPENDIX_B_KEY);
  const roundKeys = roundKeys128(key);
  const asked: Uint8Array[] = [];
  const oracle: SquareOracle = (block) => {
    if (asked.length < SET_SIZE) asked.push(block.slice());
    return cutEncrypt(roundKeys, block);
  };
  const result = drive(squareAttack({ oracle, seed }));
  const answers = asked.map((block) => cutEncrypt(roundKeys, block));
  return { result, answers };
}

// Every guess for one byte whose balanced sum over the answers is 00. Counted in this test.
function keptFor(answers: readonly Uint8Array[], byte: number): number[] {
  const kept: number[] = [];
  for (let guess = 0; guess < SET_SIZE; guess++) {
    let sum = 0;
    for (const answer of answers) {
      sum ^= invSubByte((answer[byte] ?? 0) ^ guess);
    }
    if (sum === 0) kept.push(guess);
  }
  return kept;
}

// Finds one seed where set 1 leaves a chance survivor for byte 0, and one where it leaves none.
function seedsWithAndWithout(): {
  withSurvivor: number;
  withoutSurvivor: number;
} {
  let withSurvivor: number | null = null;
  let withoutSurvivor: number | null = null;
  for (let seed = 1; seed <= 60; seed++) {
    const { result, answers } = setOneAnswers(seed);
    const recovered = recoveredByte(result.roundKey4, 0);
    const kept = keptFor(answers, 0);
    if (recovered === null || !kept.includes(recovered)) {
      throw new Error(
        `seed ${seed} did not recover a key byte that set 1 keeps`,
      );
    }
    if (kept.length > 1 && withSurvivor === null) withSurvivor = seed;
    if (kept.length === 1 && withoutSurvivor === null) withoutSurvivor = seed;
  }
  if (withSurvivor === null || withoutSurvivor === null) {
    throw new Error("no seed in 1 to 60 gave both cases");
  }
  return { withSurvivor, withoutSurvivor };
}

describe("worked lines after set 1, for a seed with a chance survivor and one without", () => {
  const seeds = seedsWithAndWithout();

  test("a seed with a chance survivor for byte 0 gives the line that set 2 rules it out", () => {
    const { result, answers } = setOneAnswers(seeds.withSurvivor);
    const check = result.setOneChecks[0] as SquareByteCheck;
    const recovered = recoveredByte(result.roundKey4, 0);
    // Expected from this test's own count of the answers, with set 2 counted the same way.
    const keptOne = keptFor(answers, 0);
    expect(keptOne.length).toBeGreaterThan(1);
    expect(check.setOneKept).toEqual(keptOne);
    const staying = stayingGuess(check, recovered);
    expect(staying).toBe(recovered);
    const chance = keptOne.filter((guess) => guess !== recovered);
    expect(chance.length).toBeGreaterThan(0);
    const setTwo = check.setTwoKept;
    const expected: string[] = [];
    const outOfSetTwo = chance.filter((guess) => !setTwo.includes(guess));
    const inSetTwo = chance.filter((guess) => setTwo.includes(guess));
    if (outOfSetTwo.length === 1) {
      expected.push(
        `Guess ${hexByte(outOfSetTwo[0] ?? 0)} also stays, but only by chance. Set 2 rules it out.`,
      );
    }
    if (inSetTwo.length === 1) {
      expected.push(
        `Guess ${hexByte(inSetTwo[0] ?? 0)} also stays after set 2, so only the check block rules it out.`,
      );
    }
    expect(chanceLines(check, staying)).toEqual(expected);
    expect(expected.length).toBeGreaterThan(0);
  });

  test("a seed without a chance survivor for byte 0 gives no chance line", () => {
    const { result, answers } = setOneAnswers(seeds.withoutSurvivor);
    const check = result.setOneChecks[0] as SquareByteCheck;
    const recovered = recoveredByte(result.roundKey4, 0);
    expect(keptFor(answers, 0)).toEqual([recovered]);
    expect(chanceLines(check, stayingGuess(check, recovered))).toEqual([]);
  });
});

describe("the copy of the worked lines", () => {
  const base: SquareByteCheck = {
    byte: 0,
    stays: { guess: 0, sum: 0 },
    ruledOut: { guess: 1, sum: 0x7b },
    setOneKept: [0x00],
    setTwoKept: [0x00],
  };

  test("two chance survivors that set 2 rules out are named in one line, in plural", () => {
    const check: SquareByteCheck = {
      ...base,
      setOneKept: [0x00, 0x53, 0xa1],
      setTwoKept: [0x00],
    };
    expect(chanceLines(check, 0x00)).toEqual([
      "Guesses 53 and a1 also stay, but only by chance. Set 2 rules them out.",
    ]);
  });

  test("a chance survivor that set 2 keeps is named for the check block", () => {
    const check: SquareByteCheck = {
      ...base,
      setOneKept: [0x00, 0x4c],
      setTwoKept: [0x00, 0x4c],
    };
    expect(chanceLines(check, 0x00)).toEqual([
      "Guess 4c also stays after set 2, so only the check block rules it out.",
    ]);
  });

  test("a guess that is not kept by set 1 is never named as staying", () => {
    const check: SquareByteCheck = { ...base, setOneKept: [0x10] };
    expect(stayingGuess(check, 0x22)).toBe(0x00);
    expect(stayingGuess(check, 0x10)).toBe(0x10);
    expect(stayingGuess(check, null)).toBe(0x00);
  });

  test("the recovered byte is read from the run's round key 4, and null without one", () => {
    expect(recoveredByte("00112233445566778899aabbccddeeff", 3)).toBe(0x33);
    expect(recoveredByte("", 3)).toBeNull();
  });

  test("the time label is a whole number of milliseconds, or under 1 ms", () => {
    expect(timeLabel(0.4)).toBe("under 1 ms");
    expect(timeLabel(0.99)).toBe("under 1 ms");
    expect(timeLabel(1)).toBe("1 ms");
    expect(timeLabel(12.4)).toBe("12 ms");
    expect(timeLabel(12.5)).toBe("13 ms");
  });
});
