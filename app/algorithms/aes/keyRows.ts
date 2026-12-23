// The keyboard map rows of the AES page, from the Keyboard Map table of the UI spec, in row order.
// The player shows them in its keyboard map dialog. Grid and round strip rows apply only inside
// those controls.

export const AES_KEY_ROWS: readonly (readonly [string, string])[] = [
  ["Space", "Play or pause (not while focus is in a grid or the round strip)"],
  ["Right arrow", "Step forward one operation, or one byte in byte mode"],
  ["Left arrow", "Step back one operation, or one byte in byte mode"],
  ["Shift + Right arrow", "Next round"],
  ["Shift + Left arrow", "Previous round"],
  ["Home", "Go to start (step 0)"],
  ["End", "Go to end (last step)"],
  ["Up arrow", "Faster (next speed preset)"],
  ["Down arrow", "Slower (previous speed preset)"],
  [
    "Escape",
    "Pause playback, or cancel a running attack when focus is in the runner, or clear a pinned trace when focus is in a grid",
  ],
  ["Enter on a round chip", "Jump to that round"],
  ["Arrow keys in a grid", "Move between cells"],
  ["Home, End in a grid", "First or last cell of the row"],
  ["Ctrl + Home, Ctrl + End in a grid", "First or last cell of the grid"],
  ["Enter or Space in a grid", "Pin what the cell could be affected by"],
  ["Escape in a grid", "Clear the pin"],
  ["?", "Show or hide the keyboard map"],
];
