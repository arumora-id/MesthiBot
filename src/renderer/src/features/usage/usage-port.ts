import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface UsagePort {
  agent: Pick<MesthiBotDesktopApi["agent"], "getHostAnalytics" | "listAgents" | "onScopedEvent">;
  servers: Pick<MesthiBotDesktopApi["servers"], "onEvent">;
}

export function usagePort(): UsagePort {
  return window.mesthibot;
}
