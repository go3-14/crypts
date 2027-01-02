// The state S as a square grid, with both pointers and the cell the output is read from. The pointers differ in
// outline as well as colour, and the line below names them.
import type { GridPane, Step, TapePane, WordsPane } from "../../../trace/types";

const digits = (count: number) => Array.from({ length: count }, (_, n) => n);

export function StatePermutation({ step }: { step: Step }) {
  const grid = step.panes.find(
    (pane): pane is GridPane => pane.kind === "grid" && pane.id === "state",
  );
  const pointers = step.panes.find(
    (pane): pane is WordsPane => pane.kind === "words",
  );
  const key = step.panes.find(
    (pane): pane is TapePane => pane.kind === "tape" && pane.id === "key",
  );
  if (grid === undefined || pointers === undefined || key === undefined) {
    return null;
  }
  const small = grid.cols === 4;
  const hex = (value: number) =>
    value.toString(16).padStart(small ? 1 : 2, "0");
  const [, part = ""] = step.id.split("/");
  const moving = /^[ko]/.test(part);
  const i = Number(pointers.cells[0]);
  const j = Number(pointers.cells[1]);
  const readAt = (pane: string) => {
    const mark = step.marks.find(
      (item) => item.mark === "read" && item.ref.pane === pane,
    );
    return typeof mark?.ref.cell === "number" ? mark.ref.cell : null;
  };
  const source = readAt("state");
  const keyAt = readAt("key");

  return (
    <div className="rc4-view">
      <table className={`rc4-state rc4-state--${small ? "small" : "full"}`}>
        <caption>
          {part === "start"
            ? "The state S at the start"
            : "The state S after this step"}
        </caption>
        {small ? null : (
          <thead>
            <tr>
              <td />
              {digits(16).map((col) => (
                <th key={col} scope="col">
                  {col.toString(16)}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {digits(grid.rows).map((row) => (
            <tr key={row}>
              {small ? null : <th scope="row">{row.toString(16)}</th>}
              {digits(grid.cols).map((col) => {
                const at = row * grid.cols + col;
                const names = !moving
                  ? []
                  : [
                      ...(at === i ? ["i"] : []),
                      ...(at === j ? ["j"] : []),
                      ...(at === source ? ["out"] : []),
                    ];
                return (
                  <td
                    key={col}
                    className={[
                      "rc4-cell",
                      ...names.map((name) => `rc4-cell--${name}`),
                    ].join(" ")}
                  >
                    {small ? (
                      <span className="rc4-cell__tag">
                        {names.length > 0 ? names.join(", ") : hex(at)}
                      </span>
                    ) : null}
                    <span className="rc4-cell__value">
                      {hex(Number(grid.cells[at]))}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="rc4-text mono" data-testid="pointers">
        {`i = ${hex(i)}, j = ${hex(j)}${source === null ? "" : `. Output from S[${hex(source)}]`}`}
      </p>
      {small ? null : (
        <p className="label-muted rc4-text">
          Solid outline: i. Dashed outline: j. Filled: the output. The row is
          the first digit of a position, and the column is the second.
        </p>
      )}
      {part.startsWith("k") || part === "start" ? (
        <p className="rc4-key">
          <span className="label-muted">Key </span>
          {key.cells.map((value, n) => (
            <span
              key={n}
              className={
                n === keyAt
                  ? "rc4-key__cell rc4-key__cell--now"
                  : "rc4-key__cell"
              }
            >
              {typeof value === "string" ? value : hex(Number(value))}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}
