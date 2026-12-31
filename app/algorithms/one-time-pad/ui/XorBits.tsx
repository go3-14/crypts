// The byte of the current step as bits: message, pad and result, one above the other.
import type { Step } from "../../../trace/types";

const BITS = [7, 6, 5, 4, 3, 2, 1, 0];

export function XorBits({ step }: { step: Step | null }) {
  const cell = step?.marks.find((mark) => mark.mark === "write")?.ref.cell;
  if (step === null || cell === undefined) {
    return (
      <p className="otp-text">The bits of each byte appear here as you step.</p>
    );
  }
  const rows = step.panes.flatMap((pane) => {
    const value = pane.kind === "tape" ? pane.cells[cell] : undefined;
    return typeof value === "number"
      ? [{ id: pane.id, role: pane.role, label: pane.label, value }]
      : [];
  });
  return (
    <div className="otp-bits">
      <table>
        <caption>{`Byte ${cell + 1} in bits. A result bit is 1 when the two bits above it differ.`}</caption>
        <tbody>
          {rows.map(({ id, role, label, value }) => (
            <tr key={id} className={`otp-bits__row otp-bits__row--${role}`}>
              <th scope="row">{label}</th>
              {BITS.map((bit) => (
                <td key={bit}>{(value >> bit) & 1}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
