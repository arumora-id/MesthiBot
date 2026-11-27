import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface ProvidersPort {
  cancelProviderCodeLogin: MesthiBotDesktopApi["cancelProviderCodeLogin"];
  connectProvider: MesthiBotDesktopApi["connectProvider"];
  connectProviderInMainlandChina: MesthiBotDesktopApi["connectProviderInMainlandChina"];
  cancelProviderSignIn: MesthiBotDesktopApi["cancelProviderSignIn"];
  refreshAgentProviders: MesthiBotDesktopApi["refreshAgentProviders"];
  setProviderOn: MesthiBotDesktopApi["setProviderOn"];
  restartProvider: MesthiBotDesktopApi["restartProvider"];
  cancelProviderRestart: MesthiBotDesktopApi["cancelProviderRestart"];
  chooseInstalledCli: MesthiBotDesktopApi["chooseInstalledCli"];
  startProviderCodeLogin: MesthiBotDesktopApi["startProviderCodeLogin"];
  providerRuntimes: MesthiBotDesktopApi["providerRuntimes"];
  connectProviderAccount: MesthiBotDesktopApi["connectProviderAccount"];
  connectProviderAccountKey: MesthiBotDesktopApi["connectProviderAccountKey"];
  cancelProviderAccountSignIn: MesthiBotDesktopApi["cancelProviderAccountSignIn"];
  renameProviderAccount: MesthiBotDesktopApi["renameProviderAccount"];
  removeProviderAccount: MesthiBotDesktopApi["removeProviderAccount"];
  setProviderAccountPool: MesthiBotDesktopApi["setProviderAccountPool"];
  setLiveVoiceAccount: MesthiBotDesktopApi["setLiveVoiceAccount"];
  signOutProvider: MesthiBotDesktopApi["signOutProvider"];
  providerUsageResets: MesthiBotDesktopApi["providerUsageResets"];
  resetProviderUsage: MesthiBotDesktopApi["resetProviderUsage"];
  providerAdmin: MesthiBotDesktopApi["providerAdmin"];
}

export function providersPort(): ProvidersPort {
  return window.mesthibot;
}
