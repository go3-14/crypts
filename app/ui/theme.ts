export const THEME_STORAGE_KEY = "crypts-theme";

export type ThemeChoice = "system" | "light" | "dark";

const THEME_CHOICES: readonly string[] = ["system", "light", "dark"];

// Any stored value other than the three choices is treated as System.
export function parseTheme(value: unknown): ThemeChoice {
  if (typeof value === "string" && THEME_CHOICES.includes(value)) {
    return value as ThemeChoice;
  }
  return "system";
}

export function applyTheme(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === "system") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = choice;
  }
}

export function readStoredTheme(): ThemeChoice {
  try {
    return parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

export function storeTheme(choice: ThemeChoice): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // Storage is unavailable (private mode or blocked); the choice lasts for this page only.
  }
}

// Static string: runs before the app starts. The host also serves each page under its file name, such as
// lab.html. The router knows the page only as /lab and would draw it a second time, so the address drops
// ".html" first. The query and the fragment are kept.
export const PAGE_ADDRESS_SCRIPT =
  '(function(){var l=location,p=l.pathname.replace(/(\\/)index\\.html$|\\.html$/,"$1");if(p!==l.pathname){history.replaceState(history.state,"",p+l.search+l.hash);}})();';

// Static string: runs before first paint from the document head. Sets data-theme only for light and dark.
export const THEME_SCRIPT =
  '(function(){try{var v=localStorage.getItem("crypts-theme");if(v==="light"||v==="dark"){document.documentElement.setAttribute("data-theme",v);}}catch(e){}})();';
