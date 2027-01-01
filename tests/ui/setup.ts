// Runs before every ui test file. The site ships its own fonts (app/root.tsx), so the component tests
// must measure text in those fonts too. Without them a test measures whatever font the computer has, and
// a layout test can pass on one computer and fail on another.
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import { userEvent } from "vitest/browser";

const FACES = [
  '400 16px "Inter Variable"',
  '600 16px "Inter Variable"',
  '400 16px "JetBrains Mono Variable"',
  '600 16px "JetBrains Mono Variable"',
];

const loaded = await Promise.all(
  FACES.map((face) => document.fonts.load(face)),
);
loaded.forEach((faces, index) => {
  if (faces.length === 0) {
    throw new Error(`the site font did not load: ${FACES[index] ?? ""}`);
  }
});

// Test files share one browser window, and its mouse pointer stays where the last file left it. If a grid is then
// drawn under it, the browser reports a hover that the test did not make. Each file starts with it in the corner.
await userEvent.hover(document.documentElement, {
  position: { x: 0, y: 0 },
  force: true,
});
