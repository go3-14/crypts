// Above the player: which 64-byte block to show, and whether each operation has its own step.
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";

export interface BlockControlsProps {
  blocks: number;
  // From 0.
  block: number;
  detail: boolean;
  onChange: (block: number, detail: boolean) => void;
}

export function BlockControls({
  blocks,
  block,
  detail,
  onChange,
}: BlockControlsProps) {
  return (
    <div className="chacha-controls">
      {blocks > 1 ? (
        <ToggleGroup
          aria-label="Block"
          className="control-group"
          value={[String(block)]}
          onValueChange={(values) => {
            const next = values[0];
            if (next !== undefined) onChange(Number(next), detail);
          }}
        >
          {Array.from({ length: blocks }, (_, i) => (
            <Toggle key={i} value={String(i)} className="control-group__item">
              {`Block ${i + 1}`}
            </Toggle>
          ))}
        </ToggleGroup>
      ) : null}
      <Toggle
        className="control-button chacha-controls__detail"
        pressed={detail}
        onPressedChange={(next) => onChange(block, next)}
      >
        Show each add, XOR and rotate
      </Toggle>
    </div>
  );
}
