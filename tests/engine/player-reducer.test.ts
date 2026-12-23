import { describe, expect, it } from "vitest";
import { actionForKey } from "../../app/player/keymap";
import { segmentStartsOf } from "../../app/trace/segments";
import {
  INTERVAL_MS,
  SPEED_PRESETS,
  initialPlayerState,
  reduce,
  segmentJump,
  type PlayerState,
} from "../../app/player/reducer";

const LAST = 12;
const LINE = 16;

function at(index: number, extra: Partial<PlayerState> = {}): PlayerState {
  return { index, playing: false, speedIndex: 1, ...extra };
}

describe("initial state", () => {
  it("starts at step 0, paused, at 1x speed", () => {
    expect(initialPlayerState()).toEqual({
      index: 0,
      playing: false,
      speedIndex: 1,
    });
  });
});

describe("step and line movement", () => {
  it("steps forward and pauses", () => {
    const next = reduce(
      at(3, { playing: true }),
      { type: "step", delta: 1 },
      LAST,
      LINE,
    );
    expect(next).toEqual({ index: 4, playing: false, speedIndex: 1 });
  });

  it("keeps the index at lastIndex when stepping past the end", () => {
    const next = reduce(at(LAST), { type: "step", delta: 1 }, LAST, LINE);
    expect(next.index).toBe(LAST);
    expect(next.playing).toBe(false);
  });

  it("keeps the index at 0 when stepping back from the start", () => {
    const next = reduce(at(0), { type: "step", delta: -1 }, LAST, LINE);
    expect(next.index).toBe(0);
  });

  it("moves one line of lineSize characters and clamps at lastIndex", () => {
    expect(reduce(at(0), { type: "line", delta: 1 }, LAST, LINE).index).toBe(
      LAST,
    );
    expect(reduce(at(0), { type: "line", delta: 1 }, 40, LINE).index).toBe(16);
    expect(reduce(at(20), { type: "line", delta: 1 }, 40, LINE).index).toBe(36);
    expect(reduce(at(30), { type: "line", delta: 1 }, 40, LINE).index).toBe(40);
    expect(reduce(at(5), { type: "line", delta: -1 }, 40, LINE).index).toBe(0);
  });

  it("jumps to an index and clamps it", () => {
    expect(reduce(at(2), { type: "jump", index: 999 }, LAST, LINE).index).toBe(
      LAST,
    );
    expect(reduce(at(2), { type: "jump", index: -4 }, LAST, LINE).index).toBe(
      0,
    );
    expect(reduce(at(2), { type: "jump", index: 7 }, LAST, LINE).index).toBe(7);
  });

  it("goes home and to the end, both paused", () => {
    expect(
      reduce(at(5, { playing: true }), { type: "home" }, LAST, LINE),
    ).toEqual({ index: 0, playing: false, speedIndex: 1 });
    expect(
      reduce(at(5, { playing: true }), { type: "end" }, LAST, LINE),
    ).toEqual({ index: LAST, playing: false, speedIndex: 1 });
  });

  it("keeps index 0 when lastIndex is 0", () => {
    expect(reduce(at(0), { type: "step", delta: 1 }, 0, LINE).index).toBe(0);
    expect(reduce(at(0), { type: "end" }, 0, LINE).index).toBe(0);
  });
});

describe("playback", () => {
  it("plays from paused and pauses while playing", () => {
    const playing = reduce(at(3), { type: "toggle" }, LAST, LINE);
    expect(playing).toEqual({ index: 3, playing: true, speedIndex: 1 });
    const paused = reduce(playing, { type: "toggle" }, LAST, LINE);
    expect(paused.playing).toBe(false);
  });

  it("restarts at 0 and plays when toggled at lastIndex", () => {
    const next = reduce(at(LAST), { type: "toggle" }, LAST, LINE);
    expect(next).toEqual({ index: 0, playing: true, speedIndex: 1 });
  });

  it("ticks one step forward and keeps playing", () => {
    const next = reduce(at(3, { playing: true }), { type: "tick" }, LAST, LINE);
    expect(next).toEqual({ index: 4, playing: true, speedIndex: 1 });
  });

  it("stops playing when a tick reaches lastIndex", () => {
    const next = reduce(
      at(LAST - 1, { playing: true }),
      { type: "tick" },
      LAST,
      LINE,
    );
    expect(next).toEqual({ index: LAST, playing: false, speedIndex: 1 });
  });

  it("pause stops playback", () => {
    const next = reduce(
      at(2, { playing: true }),
      { type: "pause" },
      LAST,
      LINE,
    );
    expect(next.playing).toBe(false);
    expect(next.index).toBe(2);
  });
});

describe("speed", () => {
  it("moves one preset faster and stays at the top", () => {
    expect(
      reduce(at(0, { speedIndex: 2 }), { type: "faster" }, LAST, LINE)
        .speedIndex,
    ).toBe(3);
    expect(
      reduce(at(0, { speedIndex: 3 }), { type: "faster" }, LAST, LINE)
        .speedIndex,
    ).toBe(3);
  });

  it("moves one preset slower and stays at the bottom", () => {
    expect(
      reduce(at(0, { speedIndex: 1 }), { type: "slower" }, LAST, LINE)
        .speedIndex,
    ).toBe(0);
    expect(
      reduce(at(0, { speedIndex: 0 }), { type: "slower" }, LAST, LINE)
        .speedIndex,
    ).toBe(0);
  });

  it("sets a clamped speed index directly", () => {
    expect(
      reduce(at(0), { type: "speed", speedIndex: 9 }, LAST, LINE).speedIndex,
    ).toBe(3);
  });

  it("has the four presets and their intervals", () => {
    expect(SPEED_PRESETS).toEqual([0.5, 1, 2, 4]);
    expect(INTERVAL_MS[0.5]).toBe(1600);
    expect(INTERVAL_MS[1]).toBe(800);
    expect(INTERVAL_MS[2]).toBe(400);
    expect(INTERVAL_MS[4]).toBe(200);
  });
});

describe("actionForKey", () => {
  it("maps the playback keys", () => {
    expect(actionForKey({ key: " ", shiftKey: false })).toEqual({
      type: "toggle",
    });
    expect(actionForKey({ key: "ArrowRight", shiftKey: false })).toEqual({
      type: "step",
      delta: 1,
    });
    expect(actionForKey({ key: "ArrowLeft", shiftKey: false })).toEqual({
      type: "step",
      delta: -1,
    });
    expect(actionForKey({ key: "Escape", shiftKey: false })).toEqual({
      type: "pause",
    });
    expect(actionForKey({ key: "ArrowUp", shiftKey: false })).toEqual({
      type: "faster",
    });
    expect(actionForKey({ key: "ArrowDown", shiftKey: false })).toEqual({
      type: "slower",
    });
    expect(actionForKey({ key: "Home", shiftKey: false })).toEqual({
      type: "home",
    });
    expect(actionForKey({ key: "End", shiftKey: false })).toEqual({
      type: "end",
    });
  });

  it("maps Shift with the arrows to a line", () => {
    expect(actionForKey({ key: "ArrowRight", shiftKey: true })).toEqual({
      type: "line",
      delta: 1,
    });
    expect(actionForKey({ key: "ArrowLeft", shiftKey: true })).toEqual({
      type: "line",
      delta: -1,
    });
  });

  it("maps every other key to nothing", () => {
    expect(actionForKey({ key: "a", shiftKey: false })).toBeNull();
    expect(actionForKey({ key: "?", shiftKey: true })).toBeNull();
    expect(actionForKey({ key: "Enter", shiftKey: false })).toBeNull();
  });
});

describe("actionForKey ignores modifier chords (WR-13)", () => {
  const base = {
    key: "ArrowLeft",
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
  };

  it("returns no action for Alt + ArrowLeft, which is the browser Back chord", () => {
    expect(actionForKey({ ...base, altKey: true })).toBeNull();
  });

  it("returns no action for Ctrl, Alt or Meta with any mapped key", () => {
    for (const key of [" ", "ArrowRight", "Home", "End", "ArrowUp", "Escape"]) {
      expect(actionForKey({ ...base, key, ctrlKey: true })).toBeNull();
      expect(actionForKey({ ...base, key, altKey: true })).toBeNull();
      expect(actionForKey({ ...base, key, metaKey: true })).toBeNull();
    }
  });

  it("still maps the plain key", () => {
    expect(actionForKey(base)).toEqual({ type: "step", delta: -1 });
  });
});

describe("segment jumps (W-2)", () => {
  const STARTS = [0, 4, 8, 12];

  it("moves forward to the next segment start, and stays at the last segment", () => {
    expect(segmentJump(0, STARTS, 1)).toBe(4);
    expect(segmentJump(3, STARTS, 1)).toBe(4);
    expect(segmentJump(5, STARTS, 1)).toBe(8);
    expect(segmentJump(12, STARTS, 1)).toBe(12);
    expect(segmentJump(14, STARTS, 1)).toBe(14);
  });

  it("moves back to the previous segment start, and stays at the first segment start", () => {
    // From inside a segment, back goes to the start of the previous segment, not this segment's start.
    expect(segmentJump(9, STARTS, -1)).toBe(4);
    expect(segmentJump(8, STARTS, -1)).toBe(4);
    expect(segmentJump(4, STARTS, -1)).toBe(0);
    expect(segmentJump(0, STARTS, -1)).toBe(0);
  });

  it("goes to the start of the current segment when there is no earlier one", () => {
    expect(segmentJump(3, STARTS, -1)).toBe(0);
  });

  it("keeps the index when the trace has no segments", () => {
    expect(segmentJump(5, [], 1)).toBe(5);
    expect(segmentJump(5, [], -1)).toBe(5);
  });

  it("lists each segment start once, in order, and keeps a zero-length segment's start", () => {
    expect(
      segmentStartsOf([
        { id: "rk0", title: "", start: 0, length: 1 },
        { id: "rk1", title: "", start: 0, length: 0 },
        { id: "rk2", title: "", start: 1, length: 4 },
        { id: "rk3", title: "", start: 5, length: 4 },
      ]),
    ).toEqual([0, 1, 5]);
  });

  it("reduce moves by segment when segment starts are given, and by lineSize when they are not", () => {
    const start = initialPlayerState();
    expect(
      reduce(start, { type: "line", delta: 1 }, 40, 16, STARTS).index,
    ).toBe(4);
    expect(reduce(start, { type: "line", delta: 1 }, 40, 16, null).index).toBe(
      16,
    );
    expect(reduce(start, { type: "line", delta: 1 }, 40, 16).index).toBe(16);
  });
});
