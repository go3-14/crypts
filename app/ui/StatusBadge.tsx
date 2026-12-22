import type { Status } from "../catalogue/types";
import { Icon, type IconName } from "./Icon";

const STATUS_DISPLAY: Record<
  Status,
  { word: string; icon: IconName; className: string }
> = {
  secure: {
    word: "Secure",
    icon: "check_circle",
    className: "status-badge--secure",
  },
  legacy: {
    word: "Legacy",
    icon: "history",
    className: "status-badge--legacy",
  },
  broken: { word: "Broken", icon: "report", className: "status-badge--broken" },
  topic: { word: "Topic", icon: "menu_book", className: "status-badge--topic" },
};

export function StatusBadge({
  status,
  quantum = false,
  asOf,
}: {
  status: Status;
  quantum?: boolean;
  asOf?: string;
}) {
  const display = STATUS_DISPLAY[status];
  return (
    <span className="status-group">
      <span className={`status-badge ${display.className}`}>
        <Icon name={display.icon} size={16} />
        <span>{display.word}</span>
      </span>
      {quantum ? (
        <span className="status-badge status-badge--quantum">
          <Icon name="hexagon" size={16} />
          <span>Quantum-vulnerable</span>
        </span>
      ) : null}
      {asOf ? <span className="label-muted">as of {asOf}</span> : null}
    </span>
  );
}
