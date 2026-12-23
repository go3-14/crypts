import { invSubByte, subByte } from "../../../engine/aes";
import { PICTURE, hexByte } from "../copy";
import "./aes.css";

const DIGITS = "0123456789abcdef";

export interface SboxTableProps {
  // The inverse S-box, used by the decrypt pictures. Its values come from invSubByte.
  inverse?: boolean;
}

// The 16 by 16 S-box as a table. The row is the high hex digit of the input byte and the column is the
// low hex digit. Every value comes from subByte (or invSubByte), so no table is typed in. The table
// scrolls inside its own box, and the box takes focus so a keyboard user can scroll it.
export function SboxTable({ inverse = false }: SboxTableProps) {
  const lookup = inverse ? invSubByte : subByte;
  const caption = inverse ? PICTURE.invSboxCaption : PICTURE.sboxCaption;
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
              {Array.from(DIGITS, (digit) => (
                <th key={digit} scope="col">
                  {digit}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(DIGITS, (rowDigit, row) => (
              <tr key={rowDigit}>
                <th scope="row">{rowDigit}</th>
                {Array.from({ length: 16 }, (_, column) => (
                  <td key={column}>{hexByte(lookup(16 * row + column))}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
