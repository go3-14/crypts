import { invSubByte, subByte } from "../../../engine/aes";
import { PICTURE, hexByte } from "../copy";
import "./aes.css";

const DIGITS = "0123456789abcdef";

export interface SboxTableProps {
  // The inverse S-box, used by the decrypt pictures. Its values come from invSubByte.
  inverse?: boolean;
  // The row and column of the example lookup, 0 to 15. Their header and the cell are marked with bold
  // text and an outline, so the lookup can be followed without colour.
  markRow?: number;
  markColumn?: number;
}

function validDigit(value: number | undefined): number | null {
  return value !== undefined &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < 16
    ? value
    : null;
}

// The 16 by 16 S-box as a table. The row is the high hex digit of the input byte and the column is the
// low hex digit. Every value comes from subByte (or invSubByte), so no table is typed in. The caption
// is a paragraph above the scroll section, so it wraps. The scroll section takes focus, so a keyboard
// user can scroll the table.
export function SboxTable({
  inverse = false,
  markRow,
  markColumn,
}: SboxTableProps) {
  const lookup = inverse ? invSubByte : subByte;
  const caption = inverse ? PICTURE.invSboxCaption : PICTURE.sboxCaption;
  const row = validDigit(markRow);
  const column = validDigit(markColumn);
  return (
    <>
      <p className="sbox-table__caption">{caption}</p>
      <section
        className="aes-scroll sbox-table__scroll"
        tabIndex={0}
        aria-label={caption}
      >
        <table className="sbox-table mono">
          <thead>
            <tr>
              <th scope="col" aria-label="row and column" />
              {Array.from(DIGITS, (digit, index) => (
                <th
                  key={digit}
                  scope="col"
                  className={index === column ? "sbox-table__mark" : undefined}
                  data-column={index}
                >
                  {digit}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(DIGITS, (rowDigit, high) => (
              <tr key={rowDigit}>
                <th
                  scope="row"
                  className={high === row ? "sbox-table__mark" : undefined}
                  data-row={high}
                >
                  {rowDigit}
                </th>
                {Array.from({ length: 16 }, (_, low) => {
                  const marked = high === row && low === column;
                  return (
                    <td
                      key={low}
                      className={
                        marked ? "sbox-table__mark sbox-table__cell" : undefined
                      }
                      data-row={high}
                      data-column={low}
                    >
                      {hexByte(lookup(16 * high + low))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
