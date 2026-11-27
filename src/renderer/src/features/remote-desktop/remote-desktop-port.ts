import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface RemoteDesktopPort {
  remoteDesktop: Pick<
    MesthiBotDesktopApi["remoteDesktop"],
    "connect" | "disconnect" | "list" | "onEvent" | "selectDisplay"
  >;
}

export function remoteDesktopPort(): RemoteDesktopPort {
  return window.mesthibot;
}
