import { Select } from "@base-ui/react/select";
import type { ByteFormat } from "../../engine/format";
import "./input.css";
import "./picker.css";

export const FORMAT_OPTIONS: readonly { value: ByteFormat; label: string }[] = [
  { value: "text", label: "Text (UTF-8)" },
  { value: "hex", label: "Hex" },
  { value: "binary", label: "Binary" },
  { value: "base64", label: "Base64" },
];

interface PickerOption {
  value: string;
  label: string;
}

// A Base UI select with an accessible name of its own, and a visible label that is only text.
export function PickerSelect({
  name,
  visibleLabel,
  value,
  options,
  onValueChange,
  compact = false,
}: {
  name: string;
  visibleLabel: string;
  value: string | null;
  options: readonly PickerOption[];
  onValueChange: (value: string) => void;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "picker picker--compact" : "picker"}>
      <span className="field-label">{visibleLabel}</span>
      <Select.Root
        items={options.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
        value={value}
        onValueChange={(next) => {
          if (typeof next === "string") {
            onValueChange(next);
          }
        }}
      >
        <Select.Trigger className="select-trigger" aria-label={name}>
          <span className="select-trigger__value">
            <Select.Value />
          </span>
          <svg
            className="select-trigger__chevron"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M7 10l5 5 5-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner className="select-positioner" sideOffset={4}>
            <Select.Popup className="select-popup">
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className="select-item"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
