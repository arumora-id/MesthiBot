import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface AgentDockPort {
  agentDock: MesthiBotDesktopApi["agentDock"];
  agent: Pick<MesthiBotDesktopApi["agent"], "respondToBrowserSecret">;
}

export function agentDockPort(): AgentDockPort {
  return window.mesthibot;
}
