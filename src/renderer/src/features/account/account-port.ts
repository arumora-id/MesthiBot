import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface AccountPort {
  agent: Pick<MesthiBotDesktopApi["agent"], "getUsage">;
  auth: Pick<
    MesthiBotDesktopApi["auth"],
    | "cancelMobileConnect"
    | "createMobileConnect"
    | "createMobileConnectLink"
    | "getMobileConnectLink"
    | "getState"
    | "listAccountSessions"
    | "listMobileConnectedDevices"
    | "logout"
    | "onEvent"
    | "openCompanySignIn"
    | "requestEmailCode"
    | "retry"
    | "revokeAccountSession"
    | "revokeMobileConnectedDevice"
    | "revokeMobileConnectLink"
    | "updateAvatar"
    | "updateChatColor"
    | "updateName"
    | "verifyEmailCode"
  >;
}

export function accountPort(): AccountPort {
  return window.mesthibot;
}
