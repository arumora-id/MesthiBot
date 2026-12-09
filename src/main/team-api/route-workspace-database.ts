import { classifySql } from "@mesthibot/contracts/database-sql";
import {
  parseDatabaseConnectionRef,
  parseDatabaseQueryInput,
  parseSaveDatabaseConnectionInput,
} from "@mesthibot/contracts/ipc";
import {
  WORKSPACE_DATABASE_CAPABILITY,
  WORKSPACE_DATABASE_ROUTES,
} from "@mesthibot/contracts/team-protocol/workspace-database-v1";
import { sourceText } from "@mesthibot/i18n/source";
import { WorkspaceToolDenied } from "../workspace-changes-access";
import { DatabaseWriteNeedsConfirm, type WorkspaceDatabaseAccess } from "../workspace-database-access";
import type { TeamApiAgents } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAdmin, stringField } from "./request-helpers";

const ROUTES: ReadonlySet<string> = new Set(Object.values(WORKSPACE_DATABASE_ROUTES));

export async function routeWorkspaceDatabase(
  context: TeamApiRequestContext,
  access: WorkspaceDatabaseAccess | undefined,
  agents: Pick<TeamApiAgents, "listAgents">,
  hiddenAgentIds: ReadonlySet<string>,
): Promise<RouteOutcome> {
  const { method, url, capabilities, request, json, member } = context;
  if (method !== "POST" || !ROUTES.has(url.pathname)) return "unmatched";
  if (!access || !capabilities.has(WORKSPACE_DATABASE_CAPABILITY))
    throw new HttpError(400, sourceText("error.team.workspaceDatabaseUnsupported"));
  const body = await readJson(request);
  const agentId = stringField(body, "agentId");
  if (hiddenAgentIds.has(agentId) || !agents.listAgents().some((agent) => agent.id === agentId))
    throw new HttpError(404, sourceText("error.team.agentNotFound"));
  try {
    switch (url.pathname) {
      case WORKSPACE_DATABASE_ROUTES.state:
        return json(200, await access.state(agentId));
      case WORKSPACE_DATABASE_ROUTES.save: {
        requireAdmin(member);
        const input = parseSaveDatabaseConnectionInput(body);
        return json(200, await access.save(input.agentId, input.connection));
      }
      case WORKSPACE_DATABASE_ROUTES.remove: {
        requireAdmin(member);
        const input = parseDatabaseConnectionRef(body);
        return json(200, await access.remove(input.agentId, input.connectionId));
      }
      case WORKSPACE_DATABASE_ROUTES.tables: {
        const input = parseDatabaseConnectionRef(body);
        return json(200, { tables: await access.tables(input.agentId, input.connectionId) });
      }
      default: {
        const input = parseDatabaseQueryInput(body);
        if (input.write || classifySql(input.sql) === "write") requireAdmin(member);
        return json(200, await access.query(input.agentId, input.connectionId, input.sql, input.write));
      }
    }
  } catch (error) {
    if (error instanceof WorkspaceToolDenied) throw new HttpError(403, error.message);
    if (error instanceof DatabaseWriteNeedsConfirm) throw new HttpError(409, error.message);
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, error instanceof Error ? error.message : String(error));
  }
}
