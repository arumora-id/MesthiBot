import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface SettingsPort {
  getAgentDefaults: MesthiBotDesktopApi["getAgentDefaults"];
  getAgentMemoryLimitPreference: MesthiBotDesktopApi["getAgentMemoryLimitPreference"];
  getAnalyticsPreference: MesthiBotDesktopApi["getAnalyticsPreference"];
  getAppBehaviorPreference: MesthiBotDesktopApi["getAppBehaviorPreference"];
  getApprovalAutomation: MesthiBotDesktopApi["getApprovalAutomation"];
  getBusyMessageModePreference: MesthiBotDesktopApi["getBusyMessageModePreference"];
  getExternalLinkPreference: MesthiBotDesktopApi["getExternalLinkPreference"];
  listExternalLinkBrowsers: MesthiBotDesktopApi["listExternalLinkBrowsers"];
  chooseExternalLinkApp: MesthiBotDesktopApi["chooseExternalLinkApp"];
  onExternalLinkFallback: MesthiBotDesktopApi["onExternalLinkFallback"];
  getRemoteNetworkRoute: MesthiBotDesktopApi["getRemoteNetworkRoute"];
  getRemoteSessionReusePreference: MesthiBotDesktopApi["getRemoteSessionReusePreference"];
  onAgentMemoryLimitPreference: MesthiBotDesktopApi["onAgentMemoryLimitPreference"];
  onAnalyticsPreference: MesthiBotDesktopApi["onAnalyticsPreference"];
  onApprovalAutomation: MesthiBotDesktopApi["onApprovalAutomation"];
  onOpenSettings: MesthiBotDesktopApi["onOpenSettings"];
  onOpenUpdateSettings: MesthiBotDesktopApi["onOpenUpdateSettings"];
  setAnalyticsPreference: MesthiBotDesktopApi["setAnalyticsPreference"];
  setAppBehaviorPreference: MesthiBotDesktopApi["setAppBehaviorPreference"];
  setExternalLinkPreference: MesthiBotDesktopApi["setExternalLinkPreference"];
  setRemoteNetworkRoute: MesthiBotDesktopApi["setRemoteNetworkRoute"];
  setRemoteSessionReusePreference: MesthiBotDesktopApi["setRemoteSessionReusePreference"];
  agent: Pick<
    MesthiBotDesktopApi["agent"],
    "listAgents" | "updateAgent" | "listAgentNotificationLevels" | "setAgentNotificationLevel" | "onScopedEvent"
  >;
  dynamicIsland: Pick<
    MesthiBotDesktopApi["dynamicIsland"],
    "getBuiltInDisplayGeometry" | "getPreference" | "onPreference" | "setPreference" | "setXWayland"
  >;
  notifications: Pick<MesthiBotDesktopApi["notifications"], "getPreference" | "openSettings" | "setPreference" | "test">;
  update: Pick<MesthiBotDesktopApi["update"], "getPreference" | "onPreference" | "setPreference">;
}

export function settingsPort(): SettingsPort {
  return window.mesthibot;
}
