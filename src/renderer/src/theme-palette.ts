import type { AppThemePalette } from "@mesthibot/contracts/app-appearance";

function clear(color: string, percent: number): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

function mix(color: string, other: string, percent: number): string {
  return `color-mix(in srgb, ${color}, ${other} ${percent}%)`;
}

function paletteTokens({ scheme, colors }: AppThemePalette): Record<string, string> {
  const raised = scheme === "light" ? mix(colors.canvas, "#ffffff", 70) : colors.surface;
  const tabsBar = scheme === "light" ? mix(colors.canvas, colors.surface, 30) : colors.surface;
  return {
    "--mesthibot-bg-canvas": colors.canvas,
    "--mesthibot-bg-canvas-clear": clear(colors.canvas, 0),
    "--mesthibot-bg-frame": colors.frame,
    "--mesthibot-bg-sidebar": colors.sidebar,
    "--mesthibot-bg-native-sidebar": colors.sidebar,
    "--mesthibot-bg-sheet": raised,
    "--mesthibot-bg-sheet-inset": colors.frame,
    "--mesthibot-bg-grouped": raised,
    "--mesthibot-bg-surface": raised,
    "--mesthibot-bg-surface-raised": mix(raised, colors.text, 3),
    "--mesthibot-bg-control": raised,
    "--mesthibot-bg-control-hover": mix(raised, colors.text, 4),
    "--mesthibot-bg-control-active": mix(raised, colors.text, 8),
    "--mesthibot-tabs-bar-bg": tabsBar,
    "--mesthibot-tabs-pill-bg": scheme === "light" ? raised : mix(colors.surface, colors.text, 8),
    "--mesthibot-marketplace-detail-bg": colors.frame,
    "--mesthibot-bg-overlay": clear(colors.canvas, 92),
    "--mesthibot-bg-glass": clear(raised, 76),
    "--mesthibot-scroll-edge-overlay": clear(colors.canvas, 72),

    "--mesthibot-border": clear(colors.border, 35),
    "--mesthibot-border-strong": clear(colors.border, 50),
    "--mesthibot-border-grouped": colors.border,
    "--mesthibot-dialog-ring": clear(colors.border, 70),
    "--mesthibot-image-outline": clear(colors.border, 60),
    "--mesthibot-hover": clear(colors.text, 5),

    "--mesthibot-text-primary": colors.text,
    "--mesthibot-text-secondary": mix(colors.text, colors.textMuted, 25),
    "--mesthibot-text-muted": colors.textMuted,
    "--mesthibot-text-dim": mix(colors.textMuted, colors.canvas, 30),
    "--mesthibot-text-placeholder": colors.textMuted,
    "--mesthibot-text-readable": colors.textMuted,
    "--mesthibot-text-grouped-secondary": colors.textMuted,
    "--mesthibot-settings-text-muted": colors.textMuted,

    "--mesthibot-surface-light": colors.text,
    "--mesthibot-text-on-light": colors.canvas,
    "--mesthibot-text-muted-on-light": clear(colors.canvas, 64),
    "--mesthibot-text-dim-on-light": clear(colors.canvas, 40),
    "--mesthibot-border-on-light": clear(colors.canvas, 16),

    "--mesthibot-accent": colors.accent,
    "--mesthibot-accent-hover": mix(colors.accent, colors.text, 15),
    "--mesthibot-accent-text": colors.accent,
    "--mesthibot-accent-soft": clear(colors.accent, 16),
    "--mesthibot-accent-strong": clear(colors.accent, 34),
    "--mesthibot-text-on-accent": colors.accentForeground,

    "--mesthibot-success": colors.success,
    "--mesthibot-success-text": colors.success,
    "--mesthibot-success-soft": clear(colors.success, 14),
    "--mesthibot-success-wash": clear(colors.success, 6),
    "--mesthibot-warning": colors.warning,
    "--mesthibot-warning-text": colors.warning,
    "--mesthibot-warning-soft": clear(colors.warning, 14),
    "--mesthibot-danger": colors.danger,
    "--mesthibot-danger-hover": mix(colors.danger, colors.text, 15),
    "--mesthibot-danger-text": colors.danger,
    "--mesthibot-danger-soft": clear(colors.danger, 14),
    "--mesthibot-danger-soft-hover": clear(colors.danger, 22),
    "--mesthibot-danger-focus": clear(colors.danger, 36),
    "--mesthibot-danger-border": clear(colors.danger, 45),
  };
}

let applied: string[] = [];

export function applyThemePalette(palette: AppThemePalette | null): void {
  const style = document.documentElement.style;
  for (const name of applied) style.removeProperty(name);
  applied = [];
  if (palette === null) return;
  for (const [name, value] of Object.entries(paletteTokens(palette))) {
    style.setProperty(name, value);
    applied.push(name);
  }
}
