// The step reducer driven over the three trial traces (SHA-256, RC4 with 3000 keystream bytes, and
// the toy curve). The trials checked the trace format and the attack runner, but not the player.
// These tests drive reduce() and segmentJump() the way the player does: step, line or segment jump,
// jump, Home, End, and a seeded random walk of every action.
import { describe, expect, it } from "vitest";
import {
  initialPlayerState,
  reduce,
  segmentJump,
  type PlayerAction,
  type PlayerState,
} from "../../app/player/reducer";
import { segmentStartsOf } from "../../app/trace/segments";
import {
  eccFixture,
  rc4Fixture,
  sha256Fixture,
  type TrialFixture,
} from "../trials/traces/playerFixtures";

const LINE_SIZE = 16;

const fixtures: readonly TrialFixture[] = [
  sha256Fixture(),
  rc4Fixture(3000),
  eccFixture(19),
];

function lastOf(fixture: TrialFixture): number {
  return fixture.trace.length - 1;
}

// The player passes the segment starts when Shift moves by segment (the AES rounds), and null when it
// moves by lineSize characters. The trial pages move by segment, so the tests use both forms.
function startsOf(fixture: TrialFixture): readonly number[] {
  return segmentStartsOf(fixture.trace.segments);
}

function apply(
  fixture: TrialFixture,
  state: PlayerState,
  action: PlayerAction,
  bySegment: boolean,
): PlayerState {
  return reduce(
    state,
    action,
    lastOf(fixture),
    LINE_SIZE,
    bySegment ? startsOf(fixture) : null,
  );
}

function stateAt(index: number, playing = false): PlayerState {
  return { index, playing, speedIndex: initialPlayerState().speedIndex };
}

// A small seeded generator (mulberry32), so the random walk is the same on every run.
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

for (const fixture of fixtures) {
  describe(`step reducer over ${fixture.name}`, () => {
    it("steps one at a time through every step in trace order and pauses each time", () => {
      let state = stateAt(0);
      for (let index = 1; index <= lastOf(fixture); index++) {
        state = apply(fixture, state, { type: "step", delta: 1 }, false);
        expect(state.index).toBe(index);
        expect(state.playing).toBe(false);
        expect(fixture.trace.at(state.index).id).toBe(
          fixture.trace.at(index).id,
        );
      }
      // One more step stays on the last step.
      state = apply(fixture, state, { type: "step", delta: 1 }, false);
      expect(state.index).toBe(lastOf(fixture));
    });

    it("goes home and to the end, and both ends clamp every kind of move", () => {
      const last = lastOf(fixture);
      for (const bySegment of [false, true]) {
        const end = apply(fixture, stateAt(0), { type: "end" }, bySegment);
        expect(end.index).toBe(last);
        for (const action of [
          { type: "step", delta: 1 },
          { type: "line", delta: 1 },
          { type: "jump", index: last + 1000 },
          { type: "tick" },
        ] as const) {
          expect(apply(fixture, end, action, bySegment).index).toBe(last);
        }

        const home = apply(fixture, stateAt(last), { type: "home" }, bySegment);
        expect(home.index).toBe(0);
        for (const action of [
          { type: "step", delta: -1 },
          { type: "line", delta: -1 },
          { type: "jump", index: -1000 },
        ] as const) {
          expect(apply(fixture, home, action, bySegment).index).toBe(0);
        }
      }
    });

    it("clamps a jump to the trace, and every reachable index is a real step", () => {
      const last = lastOf(fixture);
      expect(
        apply(fixture, stateAt(3), { type: "jump", index: -5 }, false).index,
      ).toBe(0);
      expect(
        apply(fixture, stateAt(3), { type: "jump", index: last + 5 }, false)
          .index,
      ).toBe(last);
      const middle = Math.floor(last / 2);
      const jumped = apply(
        fixture,
        stateAt(0),
        { type: "jump", index: middle },
        false,
      );
      expect(jumped.index).toBe(middle);
      expect(fixture.trace.at(jumped.index).id.length).toBeGreaterThan(0);
    });

    it("lands every segment jump on a real segment start, in both directions", () => {
      const starts = fixture.segmentStarts;
      // Every start is a start of the trace: the step there has the id the segment says it begins with.
      for (const segment of starts) {
        expect(fixture.trace.at(segment.start).id).toBe(segment.firstStepId);
      }
      const startIndexes = starts.map((segment) => segment.start);
      expect(startsOf(fixture)).toEqual(startIndexes);

      for (let k = 0; k < startIndexes.length; k++) {
        const here = startIndexes[k] as number;
        const forward = apply(
          fixture,
          stateAt(here),
          { type: "line", delta: 1 },
          true,
        );
        const backward = apply(
          fixture,
          stateAt(here),
          { type: "line", delta: -1 },
          true,
        );
        const expectedForward =
          startIndexes[k + 1] ?? startIndexes[startIndexes.length - 1];
        const expectedBackward = startIndexes[k - 1] ?? startIndexes[0];
        expect(forward.index).toBe(expectedForward);
        expect(backward.index).toBe(expectedBackward);
        expect(startIndexes).toContain(forward.index);
        expect(startIndexes).toContain(backward.index);
      }
    });

    it("a segment jump from inside a segment goes to the next start, and back to the previous start", () => {
      const startIndexes = fixture.segmentStarts.map(
        (segment) => segment.start,
      );
      // Pick an index strictly inside each segment that has room for one (its length is at least 2).
      // Forward goes to the next segment's start. Back goes to the previous segment's start, not to
      // this segment's start (the rule the reducer documents, and the one 02-REVIEW-UI.md item 2 asks
      // the owner to confirm).
      for (let k = 0; k < fixture.segmentStarts.length - 1; k++) {
        const segment = fixture.segmentStarts[k];
        const next = startIndexes[k + 1];
        if (segment === undefined || next === undefined) continue;
        if (next - segment.start < 2) continue;
        const inside = segment.start + 1;
        const previous = startIndexes[k - 1] ?? segment.start;
        expect(segmentJump(inside, startIndexes, 1)).toBe(next);
        expect(segmentJump(inside, startIndexes, -1)).toBe(previous);
      }
    });

    it("a seeded random walk of every action keeps the index a whole step inside the trace", () => {
      const random = seeded(0x2f6e2b1);
      const last = lastOf(fixture);
      const bySegment = true;
      const actions: readonly PlayerAction[] = [
        { type: "step", delta: 1 },
        { type: "step", delta: -1 },
        { type: "line", delta: 1 },
        { type: "line", delta: -1 },
        { type: "home" },
        { type: "end" },
        { type: "toggle" },
        { type: "pause" },
        { type: "tick" },
        { type: "faster" },
        { type: "slower" },
        { type: "speed", speedIndex: 2 },
      ];
      let state = stateAt(0);
      for (let step = 0; step < 3000; step++) {
        const roll = random();
        const action: PlayerAction =
          roll < 0.1
            ? { type: "jump", index: Math.floor(random() * (last + 40)) - 20 }
            : (actions[Math.floor(random() * actions.length)] as PlayerAction);
        state = apply(fixture, state, action, bySegment);
        expect(Number.isInteger(state.index)).toBe(true);
        expect(state.index).toBeGreaterThanOrEqual(0);
        expect(state.index).toBeLessThanOrEqual(last);
        // Reading the step at the index must not throw, as the player reads it on every move.
        expect(fixture.trace.at(state.index).id.length).toBeGreaterThan(0);
      }
    });
  });
}
