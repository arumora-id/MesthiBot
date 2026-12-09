import { decodePublishRecord, decodeWorkspacePublishState, parseSetPublishTargetInput } from "@mesthibot/contracts/ipc";
import { isDynamicRecord } from "@mesthibot/contracts/runtime-values";
import type { TeamCurrentCapability } from "@mesthibot/contracts/team-protocol/current";
import {
  WORKSPACE_PUBLISH_CAPABILITY,
  WORKSPACE_PUBLISH_ROUTES,
} from "@mesthibot/contracts/team-protocol/workspace-publish-v1";
import { sourceText } from "@mesthibot/i18n/source";
import type { Effect } from "effect";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { ResponseDecoder } from "../remote-host-decoding";
import type { RemoteRequestInit } from "../remote-server-client";
import type { RemoteWorkflowError } from "../remote-service-effects";
import type { WorkspacePublishAccess } from "../workspace-publish-access";
import { parseAgentId } from "./agent-inputs";
import type { IpcGroupHandlers } from "./define-ipc-group";
import { scopedHandler } from "./scoped-handler";

interface WorkspacePublishRemoteServers {
  supportsCapability(serverId: string, capability: TeamCurrentCapability): boolean;
  request<T>(
    serverId: string,
    path: string,
    decoder: ResponseDecoder<T>,
    init?: RemoteRequestInit,
  ): Effect.Effect<T, RemoteWorkflowError>;
}

export interface WorkspacePublishIpcDependencies {
  access: WorkspacePublishAccess;
  remoteServers: WorkspacePublishRemoteServers;
}

export function workspacePublishIpcHandlers({
  access,
  remoteServers,
}: WorkspacePublishIpcDependencies): Pick<IpcGroupHandlers, "workspacePublish"> {
  function remote<T>(serverId: string, path: string, decoder: ResponseDecoder<T>, body: unknown): Promise<T> {
    if (!remoteServers.supportsCapability(serverId, WORKSPACE_PUBLISH_CAPABILITY))
      throw new Error(sourceText("error.team.workspacePublishUnsupported"));
    return runCauseEffect(remoteServers.request(serverId, path, decoder, { method: "POST", body }));
  }
  const record: ResponseDecoder<ReturnType<typeof decodePublishRecord>> = (value) => {
    if (!isDynamicRecord(value)) throw new Error("Invalid publish response.");
    return decodePublishRecord(value.record);
  };

  return {
    workspacePublish: {
      workspacePublishState: scopedHandler(parseAgentId, {
        local: (agentId) => access.state(agentId),
        remote: (agentId, serverId) =>
          remote(serverId, WORKSPACE_PUBLISH_ROUTES.state, decodeWorkspacePublishState, { agentId }),
      }),
      setPublishTarget: scopedHandler(parseSetPublishTargetInput, {
        local: ({ agentId, target }) => access.setTarget(agentId, target),
        remote: (input, serverId) =>
          remote(serverId, WORKSPACE_PUBLISH_ROUTES.target, decodeWorkspacePublishState, input),
      }),
      publishWorkspace: scopedHandler(parseAgentId, {
        local: (agentId) => access.publish(agentId),
        remote: (agentId, serverId) => remote(serverId, WORKSPACE_PUBLISH_ROUTES.publish, record, { agentId }),
      }),
    },
  };
}
