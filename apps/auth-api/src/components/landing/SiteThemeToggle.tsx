import { createSignal, onSettled } from "solid-js";
import { LandingIcon } from "./LandingIcon";
import { useSiteChrome } from "./SiteText";

type SiteTheme = "system" | "light" | "dark";

const STORAGE_KEY = "mesthibot-site-theme";
const NEXT: Record<SiteTheme, SiteTheme> = { system: "light", light: "dark", dark: "system" };

function storedTheme(): SiteTheme {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function applyTheme(theme: SiteTheme): void {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.siteTheme;
  else root.dataset.siteTheme = theme;
}

// Colors that have their own CSS transitions would otherwise change at different speeds than the rest of the
// page. Transitions are switched off for the swap, and browsers that support it cross-fade the whole page instead.
function switchTheme(theme: SiteTheme): void {
  const root = document.documentElement;
  root.classList.add("site-theme-switching");
  const done = () => root.classList.remove("site-theme-switching");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && typeof document.startViewTransition === "function") {
    document
      .startViewTransition(() => applyTheme(theme))
      .finished.finally(done)
      .catch(() => undefined);
    return;
  }
  applyTheme(theme);
  window.requestAnimationFrame(() => window.requestAnimationFrame(done));
}

function rememberTheme(theme: SiteTheme): void {
  try {
    if (theme === "system") window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    return;
  }
}

export function SiteThemeToggle() {
  const chrome = useSiteChrome();
  const [theme, setTheme] = createSignal<SiteTheme>("system");
  onSettled(() => {
    const current = storedTheme();
    setTheme(current);
    applyTheme(current);
  });
  const choose = () => {
    const next = NEXT[theme()];
    setTheme(next);
    rememberTheme(next);
    switchTheme(next);
  };
  return (
    <button
      type="button"
      class="landing-button landing-button-secondary landing-button-sm landing-button-glass site-theme-toggle"
      aria-label={chrome().text.theme[theme()]}
      title={chrome().text.theme[theme()]}
      data-theme={theme()}
      onClick={choose}
    >
      <LandingIcon name="laptop" />
      <LandingIcon name="sun" />
      <LandingIcon name="moon" />
    </button>
  );
}
