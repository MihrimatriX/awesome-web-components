export type Theme = "light" | "dark";

const KEY = "theme";
let chosen: string | null | undefined;

export function currentTheme(): Theme {
  if (chosen === undefined) {
    // Private windows and blocked cookies make every access to localStorage throw.
    try {
      chosen = window.localStorage.getItem(KEY);
    } catch {
      chosen = null;
    }
  }
  if (chosen === "light" || chosen === "dark") return chosen;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Every colour of the site is a light-dark() pair, so this one property switches them all. */
export function applyTheme(theme: Theme): void {
  document.documentElement.style.colorScheme = theme;
}

export function toggleTheme(): Theme {
  const theme = currentTheme() === "dark" ? "light" : "dark";
  chosen = theme;
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
    // The choice then lasts until the page is closed.
  }
  applyTheme(theme);
  return theme;
}
