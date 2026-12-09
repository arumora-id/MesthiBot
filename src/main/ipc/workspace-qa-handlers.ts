import {
  decodeWorkspaceQaState,
  parseQaItemRef,
  parseSaveQaItemInput,
  parseSetQaStatusInput,
} from "@mesthibot/contracts/ipc";
import type { TeamCurrentCapability } from "@mesthibot/contracts/team-protocol/current";
import { WORKSPACE_QA_CAPABILITY, WORKSPACE_QA_ROUTES } from "@mesthibot/contracts/team-protocol/workspace-qa-v1";
import { sourceText } from "@mesthibot/i18n/source";
import type { Effect } from "effect";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { ResponseDecoder } from "../remote-host-decoding";
import type { RemoteRequestInit } from "../remote-server-client";
import type { RemoteWorkflowError } from "../remote-service-effects";
import type { WorkspaceQaAccess } from "../workspace-qa-access";
import { parseAgentId } from "./agent-inputs";
import type { IpcGroupHandlers } from "./define-ipc-group";
import { scopedHandler } from "./scoped-handler";

interface WorkspaceQaRemoteServers {
  supportsCapability(serverId: string, capability: TeamCurrentCapability): boolean;
  request<T>(
    serverId: string,
    path: string,
    decoder: ResponseDecoder<T>,
    init?: RemoteRequestInit,
  ): Effect.Effect<T, RemoteWorkflowError>;
}

export function workspaceQaIpcHandlers({
  access,
  remoteServers,
}: {
  access: WorkspaceQaAccess;
  remoteServers: WorkspaceQaRemoteServers;
}): Pick<IpcGroupHandlers, "workspaceQa"> {
  function remote(serverId: string, path: string, body: unknown) {
    if (!remoteServers.supportsCapability(serverId, WORKSPACE_QA_CAPABILITY))
      throw new Error(sourceText("error.team.workspaceQaUnsupported"));
    return runCauseEffect(remoteServers.request(serverId, path, decodeWorkspaceQaState, { method: "POST", body }));
  }
  const owner = () => sourceText("status.agent.qaOwnerTester");
  return {
    workspaceQa: {
      workspaceQaState: scopedHandler(parseAgentId, {
        local: (agentId) => access.state(agentId),
        remote: (agentId, serverId) => remote(serverId, WORKSPACE_QA_ROUTES.state, { agentId }),
      }),
      saveQaItem: scopedHandler(parseSaveQaItemInput, {
        local: ({ agentId, item }) => access.save(agentId, item),
        remote: (input, serverId) => remote(serverId, WORKSPACE_QA_ROUTES.save, input),
      }),
      setQaStatus: scopedHandler(parseSetQaStatusInput, {
        local: ({ agentId, itemId, status, note }) => access.setStatus(agentId, itemId, status, note, owner()),
        remote: (input, serverId) => remote(serverId, WORKSPACE_QA_ROUTES.status, input),
      }),
      removeQaItem: scopedHandler(parseQaItemRef, {
        local: ({ agentId, itemId }) => access.remove(agentId, itemId),
        remote: (input, serverId) => remote(serverId, WORKSPACE_QA_ROUTES.remove, input),
      }),
    },
  };
}
