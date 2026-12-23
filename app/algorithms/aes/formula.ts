// The worked formula of each operation, as TeX. Every value in a worked line comes from the step's
// values or from the engine's own byte helpers, so no number is typed in by hand, and each worked
// line is returned only when the engine agrees with the step's output. Only hex built from trace
// values enters TeX, never raw user text.
import { invMixColumn, invSubByte, mixColumn, subByte } from "../../engine/aes";
import { baseOperationId, hexByte, type AesDirection } from "./copy";

// The role colour sentinels of app/ui/Tex.tsx (ROLE_TEX_COLOURS). They are repeated here because
// that module imports KaTeX styles, which this engine-side module must not load. The UI test checks
// that the two sets agree.
const ROLE = {
  plain: "#000001",
  key: "#000002",
  state: "#000004",
} as const;

export interface FormulaValues {
  // The state byte that the operation reads. For MixColumns it is row 0 of the column.
  input: number;
  // The round key byte for AddRoundKey, or null for every other operation.
  key: number | null;
  // The byte the operation writes. For MixColumns it is row 0 of the column after the step.
  output: number;
  // The four input bytes of the column, row 0 first, for MixColumns and InvMixColumns.
  column?: readonly number[];
  // The row of the output byte, 0 to 3, for MixColumns and InvMixColumns. Absent, row 0.
  row?: number;
}

export interface WorkedFormula {
  readonly general: string;
  // Null when the step's values do not give a worked line, so the page shows the general formula alone.
  readonly worked: string | null;
}

// A hex byte in the given role colour.
function role(colour: string, value: number): string {
  return `\\textcolor{${colour}}{\\mathtt{${hexByte(value)}}}`;
}

// A matrix of the linear byte map fn (MixColumns or InvMixColumns on one column). Column j of the
// matrix is fn applied to the unit column e_j, because the map is linear.
export function mixMatrix(inverse: boolean): readonly (readonly number[])[] {
  const fn = inverse ? invMixColumn : mixColumn;
  const columns = [0, 1, 2, 3].map((j) => {
    const unit = new Uint8Array(4);
    unit[j] = 1;
    return fn(unit);
  });
  return [0, 1, 2, 3].map((row) =>
    [0, 1, 2, 3].map((col) => columns[col]?.[row] ?? 0),
  );
}

// The product M[row][col] times value, read from the engine. fn is linear, so the value placed in
// position col of a zero column gives exactly that product in row row.
function matrixProduct(
  inverse: boolean,
  row: number,
  col: number,
  value: number,
): number {
  const fn = inverse ? invMixColumn : mixColumn;
  const column = new Uint8Array(4);
  column[col] = value;
  return fn(column)[row] ?? 0;
}

// The worked product 02 times 87 for the Finite field arithmetic note, read from the engine.
export function workedFieldProduct(): {
  left: number;
  right: number;
  product: number;
} {
  const right = 0x87;
  // Row 0 of the MixColumns matrix has 02 in column 0, so this is 02 times 87.
  const product = matrixProduct(false, 0, 0, right);
  return { left: 0x02, right, product };
}

// The formula for one step. op is the listing id (with -last or a unit suffix allowed). Returns null
// for an operation with no formula: the start step and the ids that are not operations.
export function workedFormulaFor(
  op: string,
  values: FormulaValues,
  direction: AesDirection,
): WorkedFormula | null {
  const base = baseOperationId(op);
  const family = base === "ark0" ? "ark" : base.replace(/^inv-/, "");
  const isInverseOp = base.startsWith("inv-");
  const expectedInverse = direction === "decrypt";

  if (family === "ark") {
    return arkFormula(values);
  }
  if (isInverseOp !== expectedInverse) {
    return null;
  }
  const inverse = expectedInverse;

  switch (family) {
    case "sub":
      return subFormula(values, inverse);
    case "shift":
      return {
        general: inverse
          ? "s'_{r,c} = s_{r,(c-r) \\bmod 4}"
          : "s'_{r,c} = s_{r,(c+r) \\bmod 4}",
        worked: null,
      };
    case "mix":
      return mixFormula(values, inverse);
    default:
      return null;
  }
}

function subFormula(values: FormulaValues, inverse: boolean): WorkedFormula {
  const lookup = inverse ? invSubByte : subByte;
  const name = inverse ? "S^{-1}" : "S";
  const general = inverse ? "b' = S^{-1}(b)" : "b' = S(b)";
  if (lookup(values.input) !== values.output) {
    return { general, worked: null };
  }
  return {
    general,
    worked: `${name}(${role(ROLE.plain, values.input)}) = ${role(ROLE.state, values.output)}`,
  };
}

function arkFormula(values: FormulaValues): WorkedFormula {
  const general = "s' = s \\oplus k";
  if (values.key === null || (values.input ^ values.key) !== values.output) {
    return { general, worked: null };
  }
  return {
    general,
    worked: `${role(ROLE.plain, values.input)} \\oplus ${role(ROLE.key, values.key)} = ${role(ROLE.state, values.output)}`,
  };
}

function mixFormula(values: FormulaValues, inverse: boolean): WorkedFormula {
  const general = inverse ? "s' = M^{-1} \\cdot s" : "s' = M \\cdot s";
  const column = values.column;
  if (column === undefined || column.length !== 4) {
    return { general, worked: null };
  }
  const row = values.row ?? 0;
  const terms = [0, 1, 2, 3].map((col) => {
    const coefficient = mixMatrix(inverse)[row]?.[col] ?? 0;
    const byte = column[col] ?? 0;
    const product = matrixProduct(inverse, row, col, byte);
    return { coefficient, byte, product };
  });
  const sum = terms.reduce((acc, term) => acc ^ term.product, 0);
  if (sum !== values.output) {
    return { general, worked: null };
  }
  const parts = terms.map((term) =>
    term.coefficient === 1
      ? `\\mathtt{${hexByte(term.byte)}}`
      : `\\mathtt{${hexByte(term.coefficient)}}\\cdot\\mathtt{${hexByte(term.byte)}}`,
  );
  return {
    general,
    worked: `s'_{${row}} = ${parts.join(" \\oplus ")} = \\mathtt{${hexByte(values.output)}}`,
  };
}

// One product in an output byte of MixColumns: coefficient times byte, read from the engine.
export interface MixTerm {
  readonly coefficient: number;
  readonly byte: number;
  readonly product: number;
}

// The four products that make output row `row` of a column, and the XOR of them. The matrix and the
// products come from the engine, so the picture shows what the engine computed.
export function mixRowTerms(
  inverse: boolean,
  column: readonly number[],
  row: number,
): { terms: readonly MixTerm[]; result: number } {
  const matrix = mixMatrix(inverse);
  const terms: MixTerm[] = [0, 1, 2, 3].map((col) => {
    const byte = column[col] ?? 0;
    return {
      coefficient: matrix[row]?.[col] ?? 0,
      byte,
      product: matrixProduct(inverse, row, col, byte),
    };
  });
  const result = terms.reduce((acc, term) => acc ^ term.product, 0);
  return { terms, result };
}
