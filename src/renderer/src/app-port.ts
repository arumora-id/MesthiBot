import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";
import type { CompanySignInCalls } from "./features/servers/ServerCompanySignInSection";

export interface AppPort {
  getAppInfo: MesthiBotDesktopApi["getAppInfo"];
  getAppAppearancePreference: MesthiBotDesktopApi["getAppAppearancePreference"];
  getAppInterfaceSizePreference: MesthiBotDesktopApi["getAppInterfaceSizePreference"];
  getAppLanguagePreference: MesthiBotDesktopApi["getAppLanguagePreference"];
  getAppLogoColorPreference: MesthiBotDesktopApi["getAppLogoColorPreference"];
  listInstalledFonts: MesthiBotDesktopApi["listInstalledFonts"];
  onAppAppearancePreference: MesthiBotDesktopApi["onAppAppearancePreference"];
  onAppInterfaceSizePreference: MesthiBotDesktopApi["onAppInterfaceSizePreference"];
  onAppLanguagePreference: MesthiBotDesktopApi["onAppLanguagePreference"];
  onAppLogoColorPreference: MesthiBotDesktopApi["onAppLogoColorPreference"];
  openExternal: MesthiBotDesktopApi["openExternal"];
  getSentMessageStats: MesthiBotDesktopApi["getSentMessageStats"];
  reportRendererTiming: MesthiBotDesktopApi["reportRendererTiming"];
  openUrl: MesthiBotDesktopApi["openUrl"];
  openChatWindow: MesthiBotDesktopApi["openChatWindow"];
  getChatWindows: MesthiBotDesktopApi["getChatWindows"];
  onChatWindows: MesthiBotDesktopApi["onChatWindows"];
  onQuitShortcutHint: MesthiBotDesktopApi["onQuitShortcutHint"];
  setAppAppearancePreference: MesthiBotDesktopApi["setAppAppearancePreference"];
  setAppInterfaceSizePreference: MesthiBotDesktopApi["setAppInterfaceSizePreference"];
  setAppLanguagePreference: MesthiBotDesktopApi["setAppLanguagePreference"];
  setAppLogoColorPreference: MesthiBotDesktopApi["setAppLogoColorPreference"];
  agent: Pick<
    MesthiBotDesktopApi["agent"],
    | "readConversationPage"
    | "searchConversationMessages"
    | "searchConversationFiles"
    | "listRoutines"
    | "listAgents"
    | "onScopedEvent"
  >;
  agentTemplates: Pick<MesthiBotDesktopApi["agentTemplates"], "onOpenLink" | "takePendingLink">;
  acpRegistry: MesthiBotDesktopApi["acpRegistry"];
  hostedSites: MesthiBotDesktopApi["hostedSites"];
  billing: MesthiBotDesktopApi["billing"];
  credits: MesthiBotDesktopApi["credits"];
  referral: MesthiBotDesktopApi["referral"];
  license: MesthiBotDesktopApi["license"];
  auth: CompanySignInCalls &
    Pick<
      MesthiBotDesktopApi["auth"],
      "listOwnerTransfers" | "acceptOwnerTransfer" | "declineOwnerTransfer" | "onOwnerTransfersChanged"
    >;
  hostedServers: MesthiBotDesktopApi["hostedServers"];
  routineFeed: MesthiBotDesktopApi["routineFeed"];
  events: MesthiBotDesktopApi["events"];
  plugins: Pick<MesthiBotDesktopApi["plugins"], "onOpenListing" | "takePendingListing">;
  marketplace: Pick<MesthiBotDesktopApi["marketplace"], "onOpenListing" | "takePendingListing">;
  servers: Pick<
    MesthiBotDesktopApi["servers"],
    "onInvite" | "takePendingInvite" | "getOwnerTransfer" | "startOwnerTransfer" | "cancelOwnerTransfer"
  >;
}

export function appPort(): AppPort {
  return window.mesthibot;
}
