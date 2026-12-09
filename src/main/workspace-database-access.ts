import { realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { agentToolPolicyOrLegacy, toolDecision, type WorkspaceTool } from "@mesthibot/contracts/agent-tool-policy";
import { classifySql, DatabaseSqlRefused, singleStatement } from "@mesthibot/contracts/database-sql";
import {
  type AgentSummary,
  type DatabaseConnection,
  type DatabaseCredential,
  type DatabaseQueryResult,
  type DatabaseTable,
  type VaultSecretRequest,
  type VaultState,
  vaultItemAllows,
  type WorkspaceDatabaseState,
} from "@mesthibot/contracts/ipc";
import { sourceText } from "@mesthibot/i18n/source";
import { type DatabaseTarget, listTables, runQuery } from "../backend/database-drivers";
import type { WorkspaceDatabases } from "../backend/workspace-databases";
import { WorkspaceToolDenied } from "./workspace-changes-access";

export interface WorkspaceDatabaseAccess {
  state(agentId: string): Promise<WorkspaceDatabaseState>;
  save(agentId: string, connection: DatabaseConnection): Promise<WorkspaceDatabaseState>;
  remove(agentId: string, connectionId: string): Promise<WorkspaceDatabaseState>;
  tables(agentId: string, connectionId: string): Promise<DatabaseTable[]>;
  query(agentId: string, connectionId: string, sql: string, write: boolean): Promise<DatabaseQueryResult>;
}

interface DatabaseVault {
  state(): VaultState;
  reveal(request: VaultSecretRequest): string;
}

type DatabaseAgent = Pick<AgentSummary, "id" | "workspacePath" | "toolPolicy">;

export class DatabaseWriteNeedsConfirm extends Error {}

function cleanError(error: unknown, secret: string | undefined): Error {
  const message = error instanceof Error ? error.message : String(error);
  return new Error((secret ? message.replaceAll(secret, "***") : message).slice(0, 1_000));
}

export function createWorkspaceDatabaseAccess(
  databases: WorkspaceDatabases,
  vault: DatabaseVault,
  listAgents: () => readonly DatabaseAgent[],
): WorkspaceDatabaseAccess {
  function agentFor(agentId: string, tool: WorkspaceTool): DatabaseAgent {
    const agent = listAgents().find((candidate) => candidate.id === agentId);
    if (!agent) throw new Error(sourceText("error.team.agentNotFound"));
    if (toolDecision(agentToolPolicyOrLegacy(agent.toolPolicy), tool) === "deny")
      throw new WorkspaceToolDenied(sourceText("error.agent.workspaceToolDenied"));
    return agent;
  }
  function credentials(agentId: string): DatabaseCredential[] {
    const state = vault.state();
    if (state.status !== "ready") return [];
    return state.items.flatMap((item) =>
      item.kind === "login" && item.hasPassword && vaultItemAllows(item, agentId)
        ? [{ id: item.id, name: item.website ? `${item.website} (${item.username})` : item.username }]
        : [],
    );
  }
  async function state(agentId: string): Promise<WorkspaceDatabaseState> {
    const agent = agentFor(agentId, "database.read");
    return { connections: await databases.list(agent.id), credentials: credentials(agent.id) };
  }
  async function target(agent: DatabaseAgent, connectionId: string): Promise<DatabaseTarget> {
    const connection = await databases.get(agent.id, connectionId);
    if (!connection) throw new Error(sourceText("error.agent.databaseConnectionMissing"));
    if (connection.kind === "sqlite") {
      const root = await realpath(agent.workspacePath);
      const file = await realpath(resolve(root, connection.path)).catch(() => null);
      const inside = file === null ? null : relative(root, file);
      if (file === null || inside === null || inside.startsWith("..") || isAbsolute(inside))
        throw new Error(sourceText("error.agent.databaseFileMissing"));
      return { connection, secret: null, sqlitePath: file };
    }
    if (!connection.credentialId) return { connection, secret: null, sqlitePath: null };
    const login = vault.state().items.find((item) => item.id === connection.credentialId);
    if (login?.kind !== "login" || !vaultItemAllows(login, agent.id))
      throw new Error(sourceText("error.agent.databaseCredentialMissing"));
    const password = vault.reveal({ id: login.id, field: "password" });
    return { connection, secret: { user: login.username || connection.user, password }, sqlitePath: null };
  }
  return {
    state,
    async save(agentId, connection) {
      const agent = agentFor(agentId, "database.read");
      if (connection.credentialId && !credentials(agent.id).some((item) => item.id === connection.credentialId))
        throw new Error(sourceText("error.agent.databaseCredentialMissing"));
      await databases.save(agent.id, connection);
      return state(agent.id);
    },
    async remove(agentId, connectionId) {
      const agent = agentFor(agentId, "database.read");
      await databases.remove(agent.id, connectionId);
      return state(agent.id);
    },
    async tables(agentId, connectionId) {
      const agent = agentFor(agentId, "database.read");
      const resolved = await target(agent, connectionId);
      try {
        return await listTables(resolved);
      } catch (error) {
        throw cleanError(error, resolved.secret?.password);
      }
    },
    async query(agentId, connectionId, sql, write) {
      let statement: ReturnType<typeof classifySql>;
      try {
        statement = classifySql(sql);
      } catch (error) {
        if (error instanceof DatabaseSqlRefused) throw new Error(sourceText("error.agent.databaseOneStatement"));
        throw error;
      }
      const agent = agentFor(agentId, statement === "write" ? "database.write" : "database.read");
      const resolved = await target(agent, connectionId);
      if (statement === "write") {
        if (resolved.connection.readOnly) throw new Error(sourceText("error.agent.databaseReadOnly"));
        if (!write) throw new DatabaseWriteNeedsConfirm(sourceText("error.agent.databaseWriteConfirm"));
      }
      try {
        return await runQuery(resolved, singleStatement(sql), statement);
      } catch (error) {
        throw cleanError(error, resolved.secret?.password);
      }
    },
  };
}
