// The keyboard map rows for the Caesar page. The Phase 1 rows are copied from the player's map, so
// the player's own rows do not change. The four wheel rows are added for the shift Slider (UI-SPEC,
// Keyboard Map). The page passes the whole list to the player as its keyRows prop.

const PHASE_ONE_ROWS: readonly (readonly [string, string])[] = [
  ["Space", "Play or pause"],
  ["Right arrow", "Step forward one letter"],
  ["Left arrow", "Step back one letter"],
  ["Shift + Right arrow", "Next line (16 characters on desktop)"],
  ["Shift + Left arrow", "Previous line"],
  ["Home", "Go to start (step 0)"],
  ["End", "Go to end (last step)"],
  ["Up arrow", "Faster (next speed preset)"],
  ["Down arrow", "Slower (previous speed preset)"],
  [
    "Escape",
    "Pause playback; cancel a running attack when focus is in the runner",
  ],
  ["?", "Show or hide the keyboard map"],
];

const WHEEL_ROWS: readonly (readonly [string, string])[] = [
  [
    "Left arrow, Right arrow (wheel Slider focused)",
    "Shift down or up by 1 (Caesar key)",
  ],
  [
    "Up arrow, Down arrow (wheel Slider focused)",
    "Shift up or down by 1 (Caesar key)",
  ],
  ["Home, End (wheel Slider focused)", "Shift 0 or shift 25"],
  ["Page Up, Page Down (wheel Slider focused)", "Shift up or down by 5"],
];

export const CAESAR_KEY_ROWS: readonly (readonly [string, string])[] = [
  ...PHASE_ONE_ROWS,
  ...WHEEL_ROWS,
];
