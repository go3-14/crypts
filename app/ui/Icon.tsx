/// <reference types="vite/client" />
import chevronLeft from "@material-symbols/svg-400/outlined/chevron_left.svg?raw";
import chevronRight from "@material-symbols/svg-400/outlined/chevron_right.svg?raw";
import checkCircle from "@material-symbols/svg-400/outlined/check_circle.svg?raw";
import darkMode from "@material-symbols/svg-400/outlined/dark_mode.svg?raw";
import desktopWindows from "@material-symbols/svg-400/outlined/desktop_windows.svg?raw";
import arrowDownward from "@material-symbols/svg-400/outlined/arrow_downward.svg?raw";
import arrowForward from "@material-symbols/svg-400/outlined/arrow_forward.svg?raw";
import check from "@material-symbols/svg-400/outlined/check.svg?raw";
import error from "@material-symbols/svg-400/outlined/error.svg?raw";
import firstPage from "@material-symbols/svg-400/outlined/first_page.svg?raw";
import history from "@material-symbols/svg-400/outlined/history.svg?raw";
import hexagon from "@material-symbols/svg-400/outlined/hexagon.svg?raw";
import info from "@material-symbols/svg-400/outlined/info.svg?raw";
import keyboard from "@material-symbols/svg-400/outlined/keyboard.svg?raw";
import lastPage from "@material-symbols/svg-400/outlined/last_page.svg?raw";
import lock from "@material-symbols/svg-400/outlined/lock.svg?raw";
import lightMode from "@material-symbols/svg-400/outlined/light_mode.svg?raw";
import menuBook from "@material-symbols/svg-400/outlined/menu_book.svg?raw";
import moreHoriz from "@material-symbols/svg-400/outlined/more_horiz.svg?raw";
import pause from "@material-symbols/svg-400/outlined/pause.svg?raw";
import playArrow from "@material-symbols/svg-400/outlined/play_arrow.svg?raw";
import report from "@material-symbols/svg-400/outlined/report.svg?raw";

// Constant SVG markup from the build. Inserted only through dangerouslySetInnerHTML below.
const ICONS = {
  arrow_downward: arrowDownward,
  arrow_forward: arrowForward,
  check,
  chevron_left: chevronLeft,
  chevron_right: chevronRight,
  check_circle: checkCircle,
  dark_mode: darkMode,
  desktop_windows: desktopWindows,
  error,
  first_page: firstPage,
  history,
  hexagon,
  info,
  keyboard,
  last_page: lastPage,
  light_mode: lightMode,
  lock,
  menu_book: menuBook,
  more_horiz: moreHoriz,
  pause,
  play_arrow: playArrow,
  report,
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20 }: { name: IconName; size?: 16 | 20 }) {
  return (
    <span
      className="icon"
      aria-hidden="true"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
