declare module "@mesthibot/renderer-preview" {
  import type { JSX } from "@solidjs/web";

  export interface MesthiBotPlaygroundProps {
    variant?: "default" | "landing";
    theme?: "dark" | "light";
  }

  export function MesthiBotPlayground(props: MesthiBotPlaygroundProps): JSX.Element;
}
