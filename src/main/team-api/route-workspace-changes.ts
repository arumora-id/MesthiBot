import {
  WORKSPACE_CHANGES_CAPABILITY,
  WORKSPACE_CHANGES_ROUTES,
} from "@mesthibot/contracts/team-protocol/workspace-changes-v1";
import { sourceText } from "@mesthibot/i18n/source";
import { type WorkspaceChangesAccess, WorkspaceToolDenied } from "../workspace-changes-access";
import type { TeamApiAgents } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAdmin, stringField } from "./request-helpers";

const ROUTES: ReadonlySet<string> = new Set(Object.values(WORKSPACE_CHANGES_ROUTES));

export async function routeWorkspaceChanges(
  context: TeamApiRequestContext,
  access: WorkspaceChangesAccess | undefined,
  agents: Pick<TeamApiAgents, "listAgents">,
  hiddenAgentIds: ReadonlySet<string>,
): Promise<RouteOutcome> {
  const { method, url, capabilities, request, json, member } = context;
  if (method !== "POST" || !ROUTES.has(url.pathname)) return "unmatched";
  if (!access || !capabilities.has(WORKSPACE_CHANGES_CAPABILITY))
    throw new HttpError(400, sourceText("error.team.workspaceChangesUnsupported"));
  const body = await readJson(request);
  const agentId = stringField(body, "agentId");
  if (hiddenAgentIds.has(agentId) || !agents.listAgents().some((agent) => agent.id === agentId))
    throw new HttpError(404, sourceText("error.team.agentNotFound"));
  try {
    switch (url.pathname) {
      case WORKSPACE_CHANGES_ROUTES.latest:
        return json(200, { changes: await access.latest(agentId) });
      case WORKSPACE_CHANGES_ROUTES.diff:
        return json(200, { diff: await access.diff(agentId, stringField(body, "path", false, 4_096)) });
      case WORKSPACE_CHANGES_ROUTES.undo:
        requireAdmin(member);
        return json(200, { restored: await access.undo(agentId, stringField(body, "turnId", false, 200)) });
      default:
        requireAdmin(member);
        return json(200, { commit: await access.commit(agentId, stringField(body, "message", false, 500)) });
    }
  } catch (error) {
    if (error instanceof WorkspaceToolDenied) throw new HttpError(403, error.message);
    throw error;
  }
}
