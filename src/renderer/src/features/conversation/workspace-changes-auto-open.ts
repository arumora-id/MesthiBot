const PREFIX = "mesthibot.workspaceChanges.autoOpen.";

function storageKey(serverId: string, agentId: string): string {
  return `${PREFIX}${serverId}:${agentId}`;
}

export function changesAutoOpen(serverId: string, agentId: string): boolean {
  try {
    return window.localStorage.getItem(storageKey(serverId, agentId)) !== "off";
  } catch {
    return true;
  }
}

export function setChangesAutoOpen(serverId: string, agentId: string, enabled: boolean): void {
  try {
    if (enabled) window.localStorage.removeItem(storageKey(serverId, agentId));
    else window.localStorage.setItem(storageKey(serverId, agentId), "off");
  } catch {
    return;
  }
}
