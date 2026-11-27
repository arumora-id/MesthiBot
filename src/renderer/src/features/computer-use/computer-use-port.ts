import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface ComputerUsePort {
  computerUse: MesthiBotDesktopApi["computerUse"];
  remoteDesktop: Pick<MesthiBotDesktopApi["remoteDesktop"], "checkSetup">;
  update: Pick<MesthiBotDesktopApi["update"], "getStatus" | "restartWhenIdle">;
}

export function computerUsePort(): ComputerUsePort {
  return window.mesthibot;
}
