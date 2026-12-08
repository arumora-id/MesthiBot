import {
  decodeWorkspaceRun,
  decodeWorkspaceRunLog,
  decodeWorkspaceRunStopResult,
  decodeWorkspaceRunsState,
  parseWorkspaceRunInput,
  parseWorkspaceRunStartInput,
} from "@mesthibot/contracts/ipc";
import { isDynamicRecord } from "@mesthibot/contracts/runtime-values";
import type { TeamCurrentCapability } from "@mesthibot/contracts/team-protocol/current";
import { WORKSPACE_RUNS_CAPABILITY, WORKSPACE_RUNS_ROUTES } from "@mesthibot/contracts/team-protocol/workspace-runs-v1";
import { sourceText } from "@mesthibot/i18n/source";
import type { Effect } from "effect";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { ResponseDecoder } from "../remote-host-decoding";
import type { RemoteRequestInit } from "../remote-server-client";
import type { RemoteWorkflowError } from "../remote-service-effects";
import type { WorkspaceRunsAccess } from "../workspace-runs-access";
import { parseAgentId } from "./agent-inputs";
import type { IpcGroupHandlers } from "./define-ipc-group";
import { scopedHandler } from "./scoped-handler";

interface WorkspaceRunsRemoteServers {
  supportsCapability(serverId: string, capability: TeamCurrentCapability): boolean;
  request<T>(
    serverId: string,
    path: string,
    decoder: ResponseDecoder<T>,
    init?: RemoteRequestInit,
  ): Effect.Effect<T, RemoteWorkflowError>;
}

export interface WorkspaceRunsIpcDependencies {
  access: WorkspaceRunsAccess;
  remoteServers: WorkspaceRunsRemoteServers;
}

function field<T>(name: string, decode: (value: unknown) => T): ResponseDecoder<T> {
  return (value: unknown) => {
    if (!isDynamicRecord(value)) throw new Error("Invalid workspace runs response.");
    return decode(value[name]);
  };
}

export function workspaceRunsIpcHandlers({
  access,
  remoteServers,
}: WorkspaceRunsIpcDependencies): Pick<IpcGroupHandlers, "workspaceRuns"> {
  function remote<T>(serverId: string, path: string, decoder: ResponseDecoder<T>, body: unknown): Promise<T> {
    if (!remoteServers.supportsCapability(serverId, WORKSPACE_RUNS_CAPABILITY))
      throw new Error(sourceText("error.team.workspaceRunsUnsupported"));
    return runCauseEffect(remoteServers.request(serverId, path, decoder, { method: "POST", body }));
  }

  return {
    workspaceRuns: {
      workspaceRunsState: scopedHandler(parseAgentId, {
        local: (agentId) => access.state(agentId),
        remote: (agentId, serverId) =>
          remote(serverId, WORKSPACE_RUNS_ROUTES.state, decodeWorkspaceRunsState, { agentId }),
      }),
      startWorkspaceRun: scopedHandler(parseWorkspaceRunStartInput, {
        local: ({ agentId, scriptId }) => access.start(agentId, scriptId),
        remote: (input, serverId) =>
          remote(serverId, WORKSPACE_RUNS_ROUTES.start, field("run", decodeWorkspaceRun), input),
      }),
      stopWorkspaceRun: scopedHandler(parseWorkspaceRunInput, {
        local: async ({ agentId, runId }) => ({ stopped: await access.stop(agentId, runId) }),
        remote: (input, serverId) => remote(serverId, WORKSPACE_RUNS_ROUTES.stop, decodeWorkspaceRunStopResult, input),
      }),
      workspaceRunLog: scopedHandler(parseWorkspaceRunInput, {
        local: ({ agentId, runId }) => access.log(agentId, runId),
        remote: (input, serverId) =>
          remote(serverId, WORKSPACE_RUNS_ROUTES.log, field("log", decodeWorkspaceRunLog), input),
      }),
    },
  };
}
