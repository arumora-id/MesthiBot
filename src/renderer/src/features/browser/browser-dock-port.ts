import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface BrowserDockPort {
  agent: Pick<MesthiBotDesktopApi["agent"], "respondToBrowserSecret">;
  browserDock: Pick<
    MesthiBotDesktopApi["browserDock"],
    "getPresentation" | "onPresentation" | "performAction" | "setFrame"
  >;
}

export function browserDockPort(): BrowserDockPort {
  return window.mesthibot;
}
