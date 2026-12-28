// More settings (closed by default): the rotor and ring choices, the plugboard text and the note under them.
// Rings are part of the key for encryption. The staged search assumes them to be AAA.
import { useId } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { Select } from "@base-ui/react/select";
import { ROTOR_NAMES, type RotorName } from "../../../engine/enigma";

export const SETTINGS_TITLE = "More settings";
export const PLUG_HELPER =
  "Up to 10 pairs, such as AB CD EF. A letter can be in one pair only.";
export const SETTINGS_NOTE =
  "Rings and plugboard are part of the key for encryption. The search below assumes the rings are AAA.";
export const ROTOR_LABELS = [
  "Left rotor",
  "Middle rotor",
  "Right rotor",
] as const;
export const RING_LABELS = ["Left ring", "Middle ring", "Right ring"] as const;
const LETTERS = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

export interface MoreSettingsProps {
  rotors: readonly RotorName[];
  rings: readonly string[];
  plugboard: string;
  errors: { rotors?: string; plugboard?: string };
  onRotor: (index: number, rotor: RotorName) => void;
  onRing: (index: number, letter: string) => void;
  onPlugboard: (text: string) => void;
}

function ChoiceSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (next: T) => void;
}) {
  return (
    <Select.Root
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next as T);
      }}
    >
      <Select.Trigger className="select-trigger" aria-label={label}>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner className="select-positioner" sideOffset={4}>
          <Select.Popup className="select-popup">
            {options.map((option) => (
              <Select.Item key={option} value={option} className="select-item">
                <Select.ItemText>{option}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

export function MoreSettings({
  rotors,
  rings,
  plugboard,
  errors,
  onRotor,
  onRing,
  onPlugboard,
}: MoreSettingsProps) {
  const idBase = useId();
  const plugId = `${idBase}-plug`;
  const plugHelper = `${idBase}-plug-helper`;
  const plugError = `${idBase}-plug-error`;
  return (
    <Collapsible.Root className="note enigma-settings">
      <Collapsible.Trigger className="note__trigger">
        {SETTINGS_TITLE}
      </Collapsible.Trigger>
      <Collapsible.Panel className="note__body enigma-settings__body">
        <div className="enigma-settings__group">
          {ROTOR_LABELS.map((label, index) => (
            <div key={label} className="enigma-settings__field">
              <span className="field-label">{label}</span>
              <ChoiceSelect
                label={label}
                value={rotors[index] ?? "I"}
                options={ROTOR_NAMES}
                onChange={(next) => onRotor(index, next)}
              />
            </div>
          ))}
        </div>
        {errors.rotors !== undefined ? (
          <p className="enigma-key__error" role="alert">
            {errors.rotors}
          </p>
        ) : null}
        <div className="enigma-settings__group">
          {RING_LABELS.map((label, index) => (
            <div key={label} className="enigma-settings__field">
              <span className="field-label">{label}</span>
              <ChoiceSelect
                label={label}
                value={rings[index] ?? "A"}
                options={LETTERS}
                onChange={(next) => onRing(index, next)}
              />
            </div>
          ))}
        </div>
        <div className="enigma-settings__plug">
          <label htmlFor={plugId} className="field-label">
            Plugboard pairs
          </label>
          <input
            id={plugId}
            className="mono enigma-settings__plug-input"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={plugboard}
            aria-invalid={errors.plugboard !== undefined}
            aria-describedby={
              errors.plugboard !== undefined
                ? `${plugHelper} ${plugError}`
                : plugHelper
            }
            onChange={(event) => onPlugboard(event.target.value.toUpperCase())}
          />
          <p id={plugHelper} className="label-muted">
            {PLUG_HELPER}
          </p>
          {errors.plugboard !== undefined ? (
            <p id={plugError} className="enigma-key__error" role="alert">
              {errors.plugboard}
            </p>
          ) : null}
        </div>
        <p className="label-muted enigma-settings__note">{SETTINGS_NOTE}</p>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
