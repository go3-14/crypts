// Above the player: the 16-value teaching size or the real cipher (D-11).
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { Rc4Size } from "../../../engine/rc4";

export function SizeControl({
  size,
  onChange,
}: {
  size: Rc4Size;
  onChange: (size: Rc4Size) => void;
}) {
  return (
    <div className="rc4-size">
      <ToggleGroup
        aria-label="State size"
        className="control-group rc4-wrap"
        value={[String(size)]}
        onValueChange={(values) => {
          if (values[0] !== undefined) onChange(values[0] === "16" ? 16 : 256);
        }}
      >
        <Toggle value="16" className="control-group__item">
          16 values
        </Toggle>
        <Toggle value="256" className="control-group__item">
          256 values
        </Toggle>
      </ToggleGroup>
      <p className="label-muted rc4-text" data-testid="size-note">
        {size === 16
          ? "This is a teaching size, not real RC4. It works on hex digits, so each byte is two digits, high digit first."
          : "This is the real cipher. Each cell is one byte in hex."}
      </p>
    </div>
  );
}
