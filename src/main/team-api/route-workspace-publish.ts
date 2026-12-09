import { parseSetPublishTargetInput } from "@mesthibot/contracts/ipc";
import {
  WORKSPACE_PUBLISH_CAPABILITY,
  WORKSPACE_PUBLISH_ROUTES,
} from "@mesthibot/contracts/team-protocol/workspace-publish-v1";
import { sourceText } from "@mesthibot/i18n/source";
import { WorkspaceToolDenied } from "../workspace-changes-access";
import type { WorkspacePublishAccess } from "../workspace-publish-access";
import type { TeamApiAgents } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAdmin, stringField } from "./request-helpers";

const ROUTES: ReadonlySet<string> = new Set(Object.values(WORKSPACE_PUBLISH_ROUTES));

export async function routeWorkspacePublish(
  context: TeamApiRequestContext,
  access: WorkspacePublishAccess | undefined,
  agents: Pick<TeamApiAgents, "listAgents">,
  hiddenAgentIds: ReadonlySet<string>,
): Promise<RouteOutcome> {
  const { method, url, capabilities, request, json, member } = context;
  if (method !== "POST" || !ROUTES.has(url.pathname)) return "unmatched";
  if (!access || !capabilities.has(WORKSPACE_PUBLISH_CAPABILITY))
    throw new HttpError(400, sourceText("error.team.workspacePublishUnsupported"));
  const body = await readJson(request);
  const agentId = stringField(body, "agentId");
  if (hiddenAgentIds.has(agentId) || !agents.listAgents().some((agent) => agent.id === agentId))
    throw new HttpError(404, sourceText("error.team.agentNotFound"));
  try {
    switch (url.pathname) {
      case WORKSPACE_PUBLISH_ROUTES.state:
        return json(200, await access.state(agentId));
      case WORKSPACE_PUBLISH_ROUTES.target: {
        requireAdmin(member);
        const input = parseSetPublishTargetInput(body);
        return json(200, await access.setTarget(input.agentId, input.target));
      }
      default:
        requireAdmin(member);
        return json(200, { record: await access.publish(agentId) });
    }
  } catch (error) {
    if (error instanceof WorkspaceToolDenied) throw new HttpError(403, error.message);
    throw error;
  }
}
