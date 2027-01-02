// The 16 words of the state as a 4 by 4 table. In a quarter round its four words carry their letters, so they are
// not marked by colour alone.
import type { GridPane, Step } from "../../../trace/types";
import { quarterPlace } from "../trace";

const LETTERS = ["a", "b", "c", "d"];
const ROWS = [0, 1, 2, 3];

// What each word of the starting state holds.
function partOf(word: number): { role: string; name: string } {
  if (word < 4) return { role: "fixed", name: "constant" };
  if (word < 12) return { role: "key", name: "key" };
  return word === 12
    ? { role: "counter", name: "counter" }
    : { role: "nonce", name: "nonce" };
}

function WordTable({
  pane,
  caption,
  cellOf,
}: {
  pane: GridPane;
  caption: string;
  cellOf: (word: number) => { tag: string; className: string };
}) {
  return (
    <table className="chacha-words" data-words={pane.id}>
      <caption>{caption}</caption>
      <tbody>
        {ROWS.map((row) => (
          <tr key={row}>
            {ROWS.map((col) => {
              const word = 4 * row + col;
              const { tag, className } = cellOf(word);
              return (
                <td key={col} className={`chacha-word ${className}`}>
                  <span className="chacha-word__tag">{tag}</span>
                  <span className="chacha-word__value">
                    {Number(pane.cells[word] ?? 0)
                      .toString(16)
                      .padStart(8, "0")}
                  </span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const gridOf = (step: Step, id: string) =>
  step.panes.find(
    (pane): pane is GridPane => pane.kind === "grid" && pane.id === id,
  );

export function StateWords({ step }: { step: Step }) {
  const state = gridOf(step, "state");
  const initial = gridOf(step, "initial");
  if (state === undefined || initial === undefined) return null;
  const place = quarterPlace(step.id);
  const setup = step.id.endsWith("/start");
  const adding = step.id.endsWith("/add");
  const written = new Set(
    step.marks
      .filter((mark) => mark.mark === "write" && mark.ref.pane === "state")
      .map((mark) => mark.ref.cell),
  );
  const plain = (word: number) => {
    const { role, name } = partOf(word);
    return { tag: name, className: `chacha-word--${role}` };
  };

  return (
    <div className="chacha-state">
      <WordTable
        pane={state}
        caption={
          setup
            ? "The starting state: 16 words of 32 bits"
            : adding
              ? "The state after the addition"
              : "The state after this step"
        }
        cellOf={(word) => {
          if (setup) return plain(word);
          const letter = place === null ? -1 : place.cells.indexOf(word);
          return {
            tag: LETTERS[letter] ?? String(word),
            className: [
              letter >= 0 ? "chacha-word--used" : "",
              written.has(word) ? "chacha-word--written" : "",
            ].join(" "),
          };
        }}
      />
      {adding ? (
        <WordTable
          pane={initial}
          caption="The starting state, added word by word"
          cellOf={plain}
        />
      ) : null}
    </div>
  );
}
