import type { MesthiBotDesktopApi, ServerSummary } from "@mesthibot/contracts/ipc";

export interface ServersPort {
  agent: Pick<
    MesthiBotDesktopApi["agent"],
    | "getStatus"
    | "listAgents"
    | "listConversationReads"
    | "listHiddenAgents"
    | "listAgentNotificationLevels"
    | "listMcpServers"
    | "listModels"
    | "removeMcpServer"
    | "saveMcpServer"
    | "setMcpServerEnabled"
    | "testMcpServer"
    | "signInMcpServer"
    | "mcpSignInPage"
    | "mcpSignInRelay"
    | "openMcpSignInRelay"
    | "completeMcpSignInRelay"
    | "cancelMcpSignIn"
    | "signOutMcpServer"
    | "listMcpSignIns"
    | "mcpSignInApp"
    | "saveMcpSignInApp"
    | "removeMcpSignInApp"
  >;
  events: MesthiBotDesktopApi["events"];
  auth: Pick<MesthiBotDesktopApi["auth"], "onEvent">;
  browser: Pick<MesthiBotDesktopApi["browser"], "setVisible">;
  hostAdmin: Pick<
    MesthiBotDesktopApi["hostAdmin"],
    "cancelUpdate" | "getUpdateStatus" | "restartHost" | "rotateHostKey" | "startUpdate" | "updateIdentity"
  >;
  hostedServers: Pick<
    MesthiBotDesktopApi["hostedServers"],
    "list" | "openCheckout" | "openCustomCheckout" | "restart" | "wake"
  >;
  localServers: MesthiBotDesktopApi["localServers"];
  host: Pick<
    MesthiBotDesktopApi["host"],
    | "configure"
    | "getRemoteControlPolicy"
    | "getStatus"
    | "onEvent"
    | "recheckScreenRecording"
    | "rotateIdentityKey"
    | "setRemoteControlPolicy"
    | "start"
    | "stop"
    | "stopRemoteControl"
    | "updateIdentity"
  >;
  notifications: Pick<MesthiBotDesktopApi["notifications"], "onOpened" | "onWorkflowOpened">;
  remoteDesktop: Pick<
    MesthiBotDesktopApi["remoteDesktop"],
    "checkSetup" | "connect" | "disconnect" | "list" | "openSetup" | "test"
  >;
  servers: Pick<
    MesthiBotDesktopApi["servers"],
    | "getPresenceFor"
    | "join"
    | "list"
    | "onEvent"
    | "onPresence"
    | "refreshIdentity"
    | "remove"
    | "reorder"
    | "retryConnection"
    | "select"
    | "setHidden"
    | "setMuted"
    | "setNotificationLevel"
  >;
}

export function serversPort(): ServersPort {
  return window.mesthibot;
}

export type ServerAdminPort = Pick<
  MesthiBotDesktopApi["host"],
  "getPresence" | "listMembers" | "listInvites" | "createInvite" | "updateMember" | "removeMember" | "revokeInvite"
>;

export function serverAdminPort(server: Pick<ServerSummary, "id" | "kind">): ServerAdminPort {
  if (server.kind === "local") return window.mesthibot.host;
  const serverId = server.id;
  return {
    getPresence: () => window.mesthibot.servers.getPresenceFor(serverId),
    listMembers: () => window.mesthibot.servers.listMembers(serverId),
    listInvites: () => window.mesthibot.servers.listInvites(serverId),
    createInvite: (input) => window.mesthibot.servers.createInvite(input, serverId),
    updateMember: (input) => window.mesthibot.servers.updateMember(input, serverId),
    removeMember: (memberId) => window.mesthibot.servers.removeMember(memberId, serverId),
    revokeInvite: (inviteId) => window.mesthibot.servers.revokeInvite(inviteId, serverId),
  };
}

export async function activeServerId(): Promise<string> {
  if (!window.mesthibot) return "local";
  return (await window.mesthibot.servers.list()).find((item) => item.active)?.id ?? "local";
}
