import {
  decodeWorkspaceCommitResult,
  decodeWorkspaceFileDiff,
  decodeWorkspaceTurnChanges,
  decodeWorkspaceTurns,
  decodeWorkspaceUndoResult,
  parseWorkspaceCommitInput,
  parseWorkspaceFileDiffInput,
  parseWorkspaceTurnFileDiffInput,
  parseWorkspaceTurnInput,
  parseWorkspaceUndoInput,
} from "@mesthibot/contracts/ipc";
import { isDynamicRecord } from "@mesthibot/contracts/runtime-values";
import type { TeamCurrentCapability } from "@mesthibot/contracts/team-protocol/current";
import {
  WORKSPACE_CHANGES_HISTORY_CAPABILITY,
  WORKSPACE_CHANGES_HISTORY_ROUTES,
} from "@mesthibot/contracts/team-protocol/workspace-changes-history-v1";
import {
  WORKSPACE_CHANGES_CAPABILITY,
  WORKSPACE_CHANGES_ROUTES,
} from "@mesthibot/contracts/team-protocol/workspace-changes-v1";
import { sourceText } from "@mesthibot/i18n/source";
import type { Effect } from "effect";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { ResponseDecoder } from "../remote-host-decoding";
import type { RemoteRequestInit } from "../remote-server-client";
import type { RemoteWorkflowError } from "../remote-service-effects";
import type { WorkspaceChangesAccess } from "../workspace-changes-access";
import { parseAgentId } from "./agent-inputs";
import type { IpcGroupHandlers } from "./define-ipc-group";
import { scopedHandler } from "./scoped-handler";

interface WorkspaceChangesRemoteServers {
  supportsCapability(serverId: string, capability: TeamCurrentCapability): boolean;
  request<T>(
    serverId: string,
    path: string,
    decoder: ResponseDecoder<T>,
    init?: RemoteRequestInit,
  ): Effect.Effect<T, RemoteWorkflowError>;
}

export interface WorkspaceChangesIpcDependencies {
  access: WorkspaceChangesAccess;
  remoteServers: WorkspaceChangesRemoteServers;
}

function field<T>(name: string, decode: (value: unknown) => T): ResponseDecoder<T> {
  return (value: unknown) => {
    if (!isDynamicRecord(value)) throw new Error("Invalid workspace changes response.");
    return decode(value[name]);
  };
}

export function workspaceChangesIpcHandlers({
  access,
  remoteServers,
}: WorkspaceChangesIpcDependencies): Pick<IpcGroupHandlers, "workspaceChanges"> {
  function remote<T>(
    serverId: string,
    path: string,
    decoder: ResponseDecoder<T>,
    body: unknown,
    capability: TeamCurrentCapability = WORKSPACE_CHANGES_CAPABILITY,
  ): Promise<T> {
    if (!remoteServers.supportsCapability(serverId, capability))
      throw new Error(sourceText("error.team.workspaceChangesUnsupported"));
    return runCauseEffect(remoteServers.request(serverId, path, decoder, { method: "POST", body }));
  }

  return {
    workspaceChanges: {
      latestWorkspaceChanges: scopedHandler(parseAgentId, {
        local: (agentId) => access.latest(agentId),
        remote: (agentId, serverId) =>
          remote(serverId, WORKSPACE_CHANGES_ROUTES.latest, field("changes", decodeWorkspaceTurnChanges), { agentId }),
      }),
      workspaceFileDiff: scopedHandler(parseWorkspaceFileDiffInput, {
        local: ({ agentId, path }) => access.diff(agentId, path),
        remote: (input, serverId) =>
          remote(serverId, WORKSPACE_CHANGES_ROUTES.diff, field("diff", decodeWorkspaceFileDiff), input),
      }),
      undoWorkspaceTurn: scopedHandler(parseWorkspaceUndoInput, {
        local: async ({ agentId, turnId }) => ({ restored: await access.undo(agentId, turnId) }),
        remote: (input, serverId) => remote(serverId, WORKSPACE_CHANGES_ROUTES.undo, decodeWorkspaceUndoResult, input),
      }),
      commitWorkspace: scopedHandler(parseWorkspaceCommitInput, {
        local: async ({ agentId, message }) => ({ commit: await access.commit(agentId, message) }),
        remote: (input, serverId) =>
          remote(serverId, WORKSPACE_CHANGES_ROUTES.commit, decodeWorkspaceCommitResult, input),
      }),
      workspaceTurns: scopedHandler(parseAgentId, {
        local: (agentId) => access.turns(agentId),
        remote: (agentId, serverId) =>
          remote(
            serverId,
            WORKSPACE_CHANGES_HISTORY_ROUTES.turns,
            field("turns", decodeWorkspaceTurns),
            { agentId },
            WORKSPACE_CHANGES_HISTORY_CAPABILITY,
          ),
      }),
      workspaceTurnChanges: scopedHandler(parseWorkspaceTurnInput, {
        local: ({ agentId, turnId }) => access.turn(agentId, turnId),
        remote: (input, serverId) =>
          remote(
            serverId,
            WORKSPACE_CHANGES_HISTORY_ROUTES.turn,
            field("changes", decodeWorkspaceTurnChanges),
            input,
            WORKSPACE_CHANGES_HISTORY_CAPABILITY,
          ),
      }),
      workspaceTurnFileDiff: scopedHandler(parseWorkspaceTurnFileDiffInput, {
        local: ({ agentId, turnId, path }) => access.turnDiff(agentId, turnId, path),
        remote: (input, serverId) =>
          remote(
            serverId,
            WORKSPACE_CHANGES_HISTORY_ROUTES.turnDiff,
            field("diff", decodeWorkspaceFileDiff),
            input,
            WORKSPACE_CHANGES_HISTORY_CAPABILITY,
          ),
      }),
    },
  };
}
