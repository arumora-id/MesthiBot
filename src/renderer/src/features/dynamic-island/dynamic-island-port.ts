import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface DynamicIslandPort {
  agent: Pick<MesthiBotDesktopApi["agent"], "acknowledgeFailedTurn" | "onScopedEvent">;
  dynamicIsland: Pick<
    MesthiBotDesktopApi["dynamicIsland"],
    | "getPreference"
    | "getPresentation"
    | "onAction"
    | "onGeometry"
    | "onPreference"
    | "onPresentation"
    | "performAction"
    | "performHaptic"
    | "publishPresentation"
    | "setInteractive"
    | "setInputRegion"
  >;
}

export function dynamicIslandPort(): DynamicIslandPort {
  return window.mesthibot;
}
