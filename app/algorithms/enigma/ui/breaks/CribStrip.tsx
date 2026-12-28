// The crib strip: the ciphertext letters in one row, and the crib letters under them at the chosen position in
// the row below. A clash has a cross, the word Clash and a dotted outline, so it is not shown by colour alone.
// The strip shows up to STRIP_SIDE ciphertext letters on each side of the crib, and it scrolls inside its box.

export const STRIP_SIDE = 8;

export interface CribStripProps {
  // Capital letters only (enigmaLetters).
  ciphertext: string;
  crib: string;
  // The 0-based position of the crib's first letter.
  position: number;
}

export function CribStrip({ ciphertext, crib, position }: CribStripProps) {
  const from = Math.max(0, position - STRIP_SIDE);
  const to = Math.min(ciphertext.length, position + crib.length + STRIP_SIDE);
  const columns: number[] = [];
  for (let j = from; j < to; j++) columns.push(j);

  return (
    <div
      className="crib-strip"
      role="table"
      aria-label="Ciphertext and crib at this position"
    >
      <div className="crib-strip__row" role="row">
        {columns.map((j) => (
          <span
            key={`cipher-${j}`}
            role="cell"
            className="crib-strip__cell crib-strip__cell--cipher"
          >
            {ciphertext.charAt(j)}
          </span>
        ))}
      </div>
      <div className="crib-strip__row" role="row">
        {columns.map((j) => {
          const i = j - position;
          if (i < 0 || i >= crib.length) {
            return (
              <span
                key={`crib-${j}`}
                role="cell"
                className="crib-strip__cell crib-strip__cell--empty"
                aria-hidden="true"
              />
            );
          }
          const clash = crib.charAt(i) === ciphertext.charAt(j);
          const name = `Crib letter ${i + 1} of ${crib.length} at ciphertext letter ${j + 1}, ${clash ? "clash" : "no clash"}`;
          return (
            <span
              key={`crib-${j}`}
              role="cell"
              aria-label={name}
              className={
                clash
                  ? "crib-strip__cell crib-strip__cell--crib crib-strip__cell--clash"
                  : "crib-strip__cell crib-strip__cell--crib"
              }
            >
              {crib.charAt(i)}
              {clash ? (
                <span className="crib-strip__cross" aria-hidden="true">
                  ×
                </span>
              ) : null}
            </span>
          );
        })}
      </div>
      <div
        className="crib-strip__row crib-strip__row--words"
        role="row"
        aria-hidden="true"
      >
        {columns.map((j) => {
          const i = j - position;
          const clash =
            i >= 0 &&
            i < crib.length &&
            crib.charAt(i) === ciphertext.charAt(j);
          return (
            <span
              key={`word-${j}`}
              role="cell"
              className="crib-strip__cell crib-strip__cell--word"
            >
              {clash ? "Clash" : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
}
