import { WORKSPACE_RUNS_CAPABILITY, WORKSPACE_RUNS_ROUTES } from "@mesthibot/contracts/team-protocol/workspace-runs-v1";
import { sourceText } from "@mesthibot/i18n/source";
import { WorkspaceToolDenied } from "../workspace-changes-access";
import type { WorkspaceRunsAccess } from "../workspace-runs-access";
import type { TeamApiAgents } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAdmin, stringField } from "./request-helpers";

const ROUTES: ReadonlySet<string> = new Set(Object.values(WORKSPACE_RUNS_ROUTES));

export async function routeWorkspaceRuns(
  context: TeamApiRequestContext,
  access: WorkspaceRunsAccess | undefined,
  agents: Pick<TeamApiAgents, "listAgents">,
  hiddenAgentIds: ReadonlySet<string>,
): Promise<RouteOutcome> {
  const { method, url, capabilities, request, json, member } = context;
  if (method !== "POST" || !ROUTES.has(url.pathname)) return "unmatched";
  if (!access || !capabilities.has(WORKSPACE_RUNS_CAPABILITY))
    throw new HttpError(400, sourceText("error.team.workspaceRunsUnsupported"));
  const body = await readJson(request);
  const agentId = stringField(body, "agentId");
  if (hiddenAgentIds.has(agentId) || !agents.listAgents().some((agent) => agent.id === agentId))
    throw new HttpError(404, sourceText("error.team.agentNotFound"));
  try {
    switch (url.pathname) {
      case WORKSPACE_RUNS_ROUTES.state:
        return json(200, await access.state(agentId));
      case WORKSPACE_RUNS_ROUTES.start:
        requireAdmin(member);
        return json(200, { run: await access.start(agentId, stringField(body, "scriptId", false, 200)) });
      case WORKSPACE_RUNS_ROUTES.stop:
        requireAdmin(member);
        return json(200, { stopped: await access.stop(agentId, stringField(body, "runId")) });
      default:
        return json(200, { log: await access.log(agentId, stringField(body, "runId")) });
    }
  } catch (error) {
    if (error instanceof WorkspaceToolDenied) throw new HttpError(403, error.message);
    throw error;
  }
}
