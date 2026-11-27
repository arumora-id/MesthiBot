import type { ProviderAdminDesktopApi } from "@mesthibot/contracts/ipc";
import type { ProviderKeyApi } from "@mesthibot/ui/features/settings/OpenCodeKeyDialog";

export const providerKeyApi: ProviderKeyApi = {
  getProviderApiKeyState: (provider) => window.mesthibot.getProviderApiKeyState(provider),
  setProviderApiKey: (input) => window.mesthibot.setProviderApiKey(input),
  clearProviderApiKey: (provider) => window.mesthibot.clearProviderApiKey(provider),
  openExternal: (destination) => window.mesthibot.openExternal(destination),
};

export function hostProviderKeyApi(
  admin: () => ProviderAdminDesktopApi,
  serverId: string,
  openExternal: ProviderKeyApi["openExternal"] = (destination) => window.mesthibot.openExternal(destination),
): ProviderKeyApi {
  return {
    onHost: true,
    getProviderApiKeyState: (provider) => admin().getApiKeyState(provider, serverId),
    setProviderApiKey: (input) => admin().setApiKey(input, serverId),
    clearProviderApiKey: (provider) => admin().clearApiKey(provider, serverId),
    openExternal,
  };
}
