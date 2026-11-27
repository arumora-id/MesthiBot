import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface SidebarPort {
  agent: Pick<
    MesthiBotDesktopApi["agent"],
    "getSidebarLayout" | "mutateSidebarLayout" | "getSidebarPins" | "setSidebarPins" | "seedSidebarPins"
  >;
  storage: Pick<MesthiBotDesktopApi["storage"], "getDisk" | "getMachineMetrics">;
  hostAdmin: Pick<MesthiBotDesktopApi["hostAdmin"], "getMachineAlerts">;
}

export type SidebarCardsPort = Pick<SidebarPort, "storage" | "hostAdmin">;

export function sidebarPort(): SidebarPort {
  return window.mesthibot;
}
