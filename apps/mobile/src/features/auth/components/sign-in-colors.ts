import { useCSSVariable } from "uniwind";

export function useSignInColors() {
  const surface = useCSSVariable("--mesthibot-bg-control-active");
  const brand = useCSSVariable("--mesthibot-logo-production");
  const onBrand = useCSSVariable("--mesthibot-logo-eye");
  const text = useCSSVariable("--mesthibot-text-primary");
  const muted = useCSSVariable("--mesthibot-text-muted");
  const danger = useCSSVariable("--mesthibot-danger");
  const success = useCSSVariable("--mesthibot-success");
  const radius = useCSSVariable("--mesthibot-radius-lg");
  return {
    surface: String(surface ?? "#2a2a2a"),
    brand: String(brand ?? "#d6adf2"),
    onBrand: String(onBrand ?? "#040007"),
    text: String(text ?? "#ffffff"),
    muted: String(muted ?? "#979797"),
    danger: String(danger ?? "#fd2f3b"),
    success: String(success ?? "#31cf76"),
    radius: Number.parseFloat(String(radius ?? "12")),
  };
}

export type SignInColors = ReturnType<typeof useSignInColors>;

export const SIGN_IN_CONTROL_HEIGHT = 52;
