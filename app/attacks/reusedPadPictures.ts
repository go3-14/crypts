// Two small one-bit pictures for the reused-pad demo, drawn by code. A solid shape and a line shape stay
// easy to recognise when one is laid over the other. A 1 is a dark pixel. Rows run from the top, left to right.

export const PICTURE_SIDE = 64;

function draw(isDark: (x: number, y: number) => boolean): Uint8Array {
  return Uint8Array.from({ length: PICTURE_SIDE ** 2 }, (_, i) =>
    isDark(i % PICTURE_SIDE, Math.floor(i / PICTURE_SIDE)) ? 1 : 0,
  );
}

const inBox = (
  x: number,
  y: number,
  left: number,
  top: number,
  right: number,
  bottom: number,
) => x >= left && x <= right && y >= top && y <= bottom;

// A solid house: a roof on a square body.
const house = draw((x, y) => {
  const roof = y >= 6 && y < 28 && Math.abs(x - 31.5) <= (y - 6) * 1.25 + 1;
  return roof || inBox(x, y, 11, 28, 52, 58);
});

// A ring, a shaft and two teeth. It starts inside the house and ends outside it, so the combined picture shows
// a light key on the dark house and a dark key beside it.
const key = draw((x, y) => {
  const fromCentre = Math.hypot(x - 24, y - 40);
  const ring = fromCentre <= 10 && fromCentre >= 5;
  const shaft = inBox(x, y, 33, 37, 62, 42);
  const teeth = inBox(x, y, 45, 42, 48, 50) || inBox(x, y, 57, 42, 60, 52);
  return ring || shaft || teeth;
});

export const PICTURES = [
  { name: "a house", bits: house },
  { name: "a key", bits: key },
] as const;

// Encrypts one bit per pixel with the lowest bit of each pad byte.
export function encryptPicture(bits: Uint8Array, pad: Uint8Array): Uint8Array {
  if (pad.length < bits.length) {
    throw new RangeError(
      `the pad has ${pad.length} bytes and the picture needs ${bits.length}`,
    );
  }
  return bits.map((bit, i) => bit ^ ((pad[i] ?? 0) & 1));
}
