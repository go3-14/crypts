import { Select } from "@base-ui/react/select";
import type { FamilyName } from "./rank";
import { FAMILY_LABEL } from "./measureInfo";

// The guess a learner makes, or "none" (UI-SPEC section 7, Guess).
export type Guess = FamilyName | "none";

const GUESS_ITEMS: readonly { value: Guess; label: string }[] = [
  { value: "none", label: "No guess" },
  { value: "English", label: FAMILY_LABEL.English },
  { value: "Monoalphabetic", label: FAMILY_LABEL.Monoalphabetic },
  { value: "Transposition", label: FAMILY_LABEL.Transposition },
  { value: "Vigenere", label: FAMILY_LABEL.Vigenere },
  { value: "Autokey", label: FAMILY_LABEL.Autokey },
  { value: "Enigma", label: FAMILY_LABEL.Enigma },
  { value: "Playfair", label: FAMILY_LABEL.Playfair },
  { value: "Hill2", label: FAMILY_LABEL.Hill2 },
  { value: "Hill3", label: FAMILY_LABEL.Hill3 },
];

// The guess select, labelled "Your guess (optional)" and listing the nine families and "No guess".
export function GuessSelect({
  value,
  onChange,
}: {
  value: Guess;
  onChange: (next: Guess) => void;
}) {
  return (
    <Select.Root
      items={GUESS_ITEMS.map((item) => ({
        value: item.value,
        label: item.label,
      }))}
      value={value}
      onValueChange={(next) => {
        const picked = GUESS_ITEMS.find((item) => item.value === next);
        if (picked !== undefined) {
          onChange(picked.value);
        }
      }}
    >
      <Select.Label className="field-label">Your guess (optional)</Select.Label>
      <Select.Trigger
        className="select-trigger ident-guess"
        aria-label="Your guess (optional)"
      >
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
            {GUESS_ITEMS.map((item) => (
              <Select.Item
                key={item.value}
                value={item.value}
                className="select-item"
              >
                <Select.ItemText>{item.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
