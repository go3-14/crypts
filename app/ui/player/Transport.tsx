import { Select } from "@base-ui/react/select";
import { Slider } from "@base-ui/react/slider";
import { Tooltip } from "@base-ui/react/tooltip";
import { Icon, type IconName } from "../Icon";
import { usePlayer } from "./PlayerProvider";
import { usePlayback } from "./usePlayback";
import "./player.css";

const SPEED_ITEMS = [
  { label: "0.5x", value: "0" },
  { label: "1x", value: "1" },
  { label: "2x", value: "2" },
  { label: "4x", value: "3" },
];

export interface TransportProps {
  // Opens the keyboard map. Absent, the keyboard button is not drawn (a player with no keyboard map).
  onOpenKeys?: () => void;
  // The name of the step slider. Absent, it reads "Step".
  sliderLabel?: string;
  // The counter text for a step and the last step. Absent, it reads "Step {index} of {last}".
  counterText?: (index: number, lastIndex: number) => string;
}

interface IconButtonProps {
  label: string;
  icon: IconName;
  onClick: () => void;
}

function IconButton({ label, icon, onClick }: IconButtonProps) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        className="transport__button"
        aria-label={label}
        data-transport-button=""
        onClick={onClick}
      >
        <Icon name={icon} size={20} />
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={8}>
          <Tooltip.Popup className="tooltip">{label}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

// The transport bar. It also owns the playback timer, so only one Transport per player.
export function Transport({
  onOpenKeys,
  sliderLabel = "Step",
  counterText,
}: TransportProps) {
  usePlayback();

  const index = usePlayer((state) => state.index);
  const playing = usePlayer((state) => state.playing);
  const lastIndex = usePlayer((state) => state.lastIndex);
  const speedIndex = usePlayer((state) => state.speedIndex);
  const dispatch = usePlayer((state) => state.dispatch);
  const setScrubbing = usePlayer((state) => state.setScrubbing);

  return (
    <div className="transport">
      <div className="transport__buttons">
        <IconButton
          label="Go to start"
          icon="first_page"
          onClick={() => dispatch({ type: "home" })}
        />
        <IconButton
          label="Step back"
          icon="chevron_left"
          onClick={() => dispatch({ type: "step", delta: -1 })}
        />
        <IconButton
          label={playing ? "Pause" : "Play"}
          icon={playing ? "pause" : "play_arrow"}
          onClick={() => dispatch({ type: "toggle" })}
        />
        <IconButton
          label="Step forward"
          icon="chevron_right"
          onClick={() => dispatch({ type: "step", delta: 1 })}
        />
        <IconButton
          label="Go to end"
          icon="last_page"
          onClick={() => dispatch({ type: "end" })}
        />
      </div>

      <Slider.Root
        className="transport__slider"
        min={0}
        max={lastIndex}
        step={1}
        value={index}
        onValueChange={(value: number) =>
          dispatch({ type: "jump", index: value })
        }
        onValueCommitted={() => setScrubbing(false)}
      >
        <Slider.Control
          className="slider-control"
          onPointerDown={() => setScrubbing(true)}
        >
          <Slider.Track className="slider-track">
            <Slider.Indicator className="slider-indicator" />
            <Slider.Thumb
              className="slider-thumb"
              getAriaLabel={() => sliderLabel}
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>

      <span className="transport__counter label-muted">
        {counterText !== undefined
          ? counterText(index, lastIndex)
          : `Step ${index} of ${lastIndex}`}
      </span>

      <Select.Root
        items={SPEED_ITEMS}
        value={String(speedIndex)}
        onValueChange={(value) => {
          if (value !== null) {
            dispatch({ type: "speed", speedIndex: Number(value) });
          }
        }}
      >
        <Select.Trigger className="transport__select" aria-label="Speed">
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner sideOffset={8}>
            <Select.Popup className="select-popup">
              {SPEED_ITEMS.map((item) => (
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

      {onOpenKeys !== undefined ? (
        <button
          type="button"
          className="transport__button"
          aria-label="Keyboard keys"
          data-transport-button=""
          onClick={() => onOpenKeys()}
        >
          <Icon name="keyboard" size={20} />
        </button>
      ) : null}
    </div>
  );
}
