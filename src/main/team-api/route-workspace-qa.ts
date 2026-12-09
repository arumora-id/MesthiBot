import { parseQaItemRef, parseSaveQaItemInput, parseSetQaStatusInput } from "@mesthibot/contracts/ipc";
import { WORKSPACE_QA_CAPABILITY, WORKSPACE_QA_ROUTES } from "@mesthibot/contracts/team-protocol/workspace-qa-v1";
import { sourceText } from "@mesthibot/i18n/source";
import { WorkspaceToolDenied } from "../workspace-changes-access";
import type { WorkspaceQaAccess } from "../workspace-qa-access";
import type { TeamApiAgents } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAdmin, stringField } from "./request-helpers";

const ROUTES: ReadonlySet<string> = new Set(Object.values(WORKSPACE_QA_ROUTES));

export async function routeWorkspaceQa(
  context: TeamApiRequestContext,
  access: WorkspaceQaAccess | undefined,
  agents: Pick<TeamApiAgents, "listAgents">,
  hiddenAgentIds: ReadonlySet<string>,
): Promise<RouteOutcome> {
  const { method, url, capabilities, request, json, member } = context;
  if (method !== "POST" || !ROUTES.has(url.pathname)) return "unmatched";
  if (!access || !capabilities.has(WORKSPACE_QA_CAPABILITY))
    throw new HttpError(400, sourceText("error.team.workspaceQaUnsupported"));
  const body = await readJson(request);
  const agentId = stringField(body, "agentId");
  if (hiddenAgentIds.has(agentId) || !agents.listAgents().some((agent) => agent.id === agentId))
    throw new HttpError(404, sourceText("error.team.agentNotFound"));
  try {
    switch (url.pathname) {
      case WORKSPACE_QA_ROUTES.state:
        return json(200, await access.state(agentId));
      case WORKSPACE_QA_ROUTES.save: {
        const input = parseSaveQaItemInput(body);
        return json(200, await access.save(input.agentId, input.item));
      }
      case WORKSPACE_QA_ROUTES.status: {
        const input = parseSetQaStatusInput(body);
        if (input.status === "waived") requireAdmin(member);
        const tester = member.name || member.username;
        return json(200, await access.setStatus(input.agentId, input.itemId, input.status, input.note, tester));
      }
      default: {
        requireAdmin(member);
        const input = parseQaItemRef(body);
        return json(200, await access.remove(input.agentId, input.itemId));
      }
    }
  } catch (error) {
    if (error instanceof WorkspaceToolDenied) throw new HttpError(403, error.message);
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, error instanceof Error ? error.message : String(error));
  }
}
