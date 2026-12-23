import { Toggle } from "@base-ui/react/toggle";
import "./dependency.css";

export interface ByteToggleProps {
  // True in byte mode: the page shows one step per byte or column.
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  // The number of steps in each mode, from the trace lengths. The helper text shows the last index,
  // which is one less than the count, so it always matches the trace.
  operationSteps: number;
  byteSteps: number;
}

// The Show each byte control (UI spec, Show each byte and place-keeping, D-01, D-26). The mapping
// between an operation and its first byte step is in dependencies.ts (operationToByte and
// byteToOperation). This component only shows the control and its counts.
export function ByteToggle({
  pressed,
  onPressedChange,
  operationSteps,
  byteSteps,
}: ByteToggleProps) {
  if (!Number.isInteger(operationSteps) || operationSteps < 1) {
    throw new RangeError(
      `a trace has at least one step, found ${operationSteps} operation steps`,
    );
  }
  if (!Number.isInteger(byteSteps) || byteSteps < 1) {
    throw new RangeError(
      `a trace has at least one step, found ${byteSteps} byte steps`,
    );
  }
  return (
    <div className="byte-toggle">
      <Toggle
        className="byte-toggle__control"
        pressed={pressed}
        onPressedChange={(next) => onPressedChange(next)}
      >
        Show each byte
      </Toggle>
      <p className="byte-toggle__help">
        {`Operation steps: 0 to ${operationSteps - 1}. Byte steps: 0 to ${byteSteps - 1}.`}
      </p>
    </div>
  );
}
