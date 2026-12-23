import { useEffect, useState } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { HydrationGate } from "./HydrationGate";
import { Icon, type IconName } from "./Icon";
import {
  applyTheme,
  readStoredTheme,
  storeTheme,
  type ThemeChoice,
} from "./theme";

const OPTIONS: { value: ThemeChoice; label: string; icon: IconName }[] = [
  { value: "system", label: "System", icon: "desktop_windows" },
  { value: "light", label: "Light", icon: "light_mode" },
  { value: "dark", label: "Dark", icon: "dark_mode" },
];

export function ThemeSwitch() {
  // System on the server and on the first render; the stored choice is read after mount.
  const [choice, setChoice] = useState<ThemeChoice>("system");

  useEffect(() => {
    const stored = readStoredTheme();
    setChoice(stored);
    applyTheme(stored);
  }, []);

  function handleChange(values: ThemeChoice[]) {
    const next = values[0];
    if (next === undefined) return;
    setChoice(next);
    applyTheme(next);
    storeTheme(next);
  }

  return (
    <HydrationGate>
      <ToggleGroup
        aria-label="Theme"
        className="theme-switch"
        value={[choice]}
        onValueChange={handleChange}
      >
        {OPTIONS.map((option) => (
          <Toggle
            key={option.value}
            value={option.value}
            className="theme-switch__item"
          >
            <Icon name={option.icon} size={16} />
            <span className="theme-switch__label">{option.label}</span>
          </Toggle>
        ))}
      </ToggleGroup>
    </HydrationGate>
  );
}
