import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface TeamPort {
  servers: Pick<MesthiBotDesktopApi["servers"], "onPresence" | "setTyping">;
}

export function teamPort(): TeamPort {
  return window.mesthibot;
}
