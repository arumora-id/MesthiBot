import { parseSetAgentRoleInput } from "@mesthibot/contracts/ipc";
import {
  AGENT_TOOL_POLICY_CAPABILITY,
  AGENT_TOOL_POLICY_ROUTES,
} from "@mesthibot/contracts/team-protocol/agent-tool-policy-v1";
import { sourceText } from "@mesthibot/i18n/source";
import type { AgentToolPolicyAccess } from "../agent-tool-policy-access";
import type { TeamApiAgents } from "./dependencies";
import { HttpError } from "./http-error";
import type { RouteOutcome, TeamApiRequestContext } from "./request-context";
import { readJson, requireAdmin, stringField } from "./request-helpers";

const ROUTES: ReadonlySet<string> = new Set(Object.values(AGENT_TOOL_POLICY_ROUTES));

export async function routeAgentToolPolicy(
  context: TeamApiRequestContext,
  access: AgentToolPolicyAccess | undefined,
  agents: Pick<TeamApiAgents, "listAgents">,
  hiddenAgentIds: ReadonlySet<string>,
): Promise<RouteOutcome> {
  const { method, url, capabilities, request, json, member } = context;
  if (method !== "POST" || !ROUTES.has(url.pathname)) return "unmatched";
  if (!access || !capabilities.has(AGENT_TOOL_POLICY_CAPABILITY))
    throw new HttpError(400, sourceText("error.agent.toolPolicyLocalOnly"));
  const body = await readJson(request);
  const agentId = stringField(body, "agentId");
  if (hiddenAgentIds.has(agentId) || !agents.listAgents().some((agent) => agent.id === agentId))
    throw new HttpError(404, sourceText("error.team.agentNotFound"));
  if (url.pathname === AGENT_TOOL_POLICY_ROUTES.get) return json(200, { role: access.get(agentId).role });
  requireAdmin(member);
  const input = parseSetAgentRoleInput(body);
  return json(200, { role: (await access.set(input.agentId, input.role)).role });
}
