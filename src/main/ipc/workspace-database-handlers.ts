import {
  decodeDatabaseQueryResult,
  decodeDatabaseTables,
  decodeWorkspaceDatabaseState,
  parseDatabaseConnectionRef,
  parseDatabaseQueryInput,
  parseSaveDatabaseConnectionInput,
} from "@mesthibot/contracts/ipc";
import { isDynamicRecord } from "@mesthibot/contracts/runtime-values";
import type { TeamCurrentCapability } from "@mesthibot/contracts/team-protocol/current";
import {
  WORKSPACE_DATABASE_CAPABILITY,
  WORKSPACE_DATABASE_ROUTES,
} from "@mesthibot/contracts/team-protocol/workspace-database-v1";
import { sourceText } from "@mesthibot/i18n/source";
import type { Effect } from "effect";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { ResponseDecoder } from "../remote-host-decoding";
import type { RemoteRequestInit } from "../remote-server-client";
import type { RemoteWorkflowError } from "../remote-service-effects";
import type { WorkspaceDatabaseAccess } from "../workspace-database-access";
import { parseAgentId } from "./agent-inputs";
import type { IpcGroupHandlers } from "./define-ipc-group";
import { scopedHandler } from "./scoped-handler";

interface WorkspaceDatabaseRemoteServers {
  supportsCapability(serverId: string, capability: TeamCurrentCapability): boolean;
  request<T>(
    serverId: string,
    path: string,
    decoder: ResponseDecoder<T>,
    init?: RemoteRequestInit,
  ): Effect.Effect<T, RemoteWorkflowError>;
}

export interface WorkspaceDatabaseIpcDependencies {
  access: WorkspaceDatabaseAccess;
  remoteServers: WorkspaceDatabaseRemoteServers;
}

export function workspaceDatabaseIpcHandlers({
  access,
  remoteServers,
}: WorkspaceDatabaseIpcDependencies): Pick<IpcGroupHandlers, "workspaceDatabase"> {
  function remote<T>(serverId: string, path: string, decoder: ResponseDecoder<T>, body: unknown): Promise<T> {
    if (!remoteServers.supportsCapability(serverId, WORKSPACE_DATABASE_CAPABILITY))
      throw new Error(sourceText("error.team.workspaceDatabaseUnsupported"));
    return runCauseEffect(remoteServers.request(serverId, path, decoder, { method: "POST", body }));
  }
  const tables: ResponseDecoder<ReturnType<typeof decodeDatabaseTables>> = (value) => {
    if (!isDynamicRecord(value)) throw new Error("Invalid database tables response.");
    return decodeDatabaseTables(value.tables);
  };

  return {
    workspaceDatabase: {
      workspaceDatabaseState: scopedHandler(parseAgentId, {
        local: (agentId) => access.state(agentId),
        remote: (agentId, serverId) =>
          remote(serverId, WORKSPACE_DATABASE_ROUTES.state, decodeWorkspaceDatabaseState, { agentId }),
      }),
      saveDatabaseConnection: scopedHandler(parseSaveDatabaseConnectionInput, {
        local: ({ agentId, connection }) => access.save(agentId, connection),
        remote: (input, serverId) =>
          remote(serverId, WORKSPACE_DATABASE_ROUTES.save, decodeWorkspaceDatabaseState, input),
      }),
      removeDatabaseConnection: scopedHandler(parseDatabaseConnectionRef, {
        local: ({ agentId, connectionId }) => access.remove(agentId, connectionId),
        remote: (input, serverId) =>
          remote(serverId, WORKSPACE_DATABASE_ROUTES.remove, decodeWorkspaceDatabaseState, input),
      }),
      databaseTables: scopedHandler(parseDatabaseConnectionRef, {
        local: ({ agentId, connectionId }) => access.tables(agentId, connectionId),
        remote: (input, serverId) => remote(serverId, WORKSPACE_DATABASE_ROUTES.tables, tables, input),
      }),
      databaseQuery: scopedHandler(parseDatabaseQueryInput, {
        local: ({ agentId, connectionId, sql, write }) => access.query(agentId, connectionId, sql, write),
        remote: (input, serverId) =>
          remote(serverId, WORKSPACE_DATABASE_ROUTES.query, decodeDatabaseQueryResult, input),
      }),
    },
  };
}
