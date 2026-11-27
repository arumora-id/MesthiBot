import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface OnboardingPort {
  getSetupState: MesthiBotDesktopApi["getSetupState"];
  saveSetup: MesthiBotDesktopApi["saveSetup"];
  onSetupState: MesthiBotDesktopApi["onSetupState"];
  servers: Pick<MesthiBotDesktopApi["servers"], "previewInvite">;
  openUrl: MesthiBotDesktopApi["openUrl"];
  getAnalyticsDefault: MesthiBotDesktopApi["getAnalyticsDefault"];
}

export function onboardingPort(): OnboardingPort {
  return window.mesthibot;
}
