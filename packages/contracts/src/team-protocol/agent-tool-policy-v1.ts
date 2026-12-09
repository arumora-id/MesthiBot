import { adminRoute, fields, identifier, type OptionalRouteCodec, oneOf } from "./admin-wire";

export const AGENT_TOOL_POLICY_CAPABILITY = "agent-tool-policy-v1";

export const AGENT_TOOL_POLICY_ROUTES = {
  get: "/v1/agent-tool-policy/get",
  set: "/v1/agent-tool-policy/set",
} as const;

const role = oneOf("chat", "developer", "reviewer", "custom");
const policy = fields({ role });

export const AGENT_TOOL_POLICY_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [AGENT_TOOL_POLICY_ROUTES.get, adminRoute(fields({ agentId: identifier }), policy)],
  [AGENT_TOOL_POLICY_ROUTES.set, adminRoute(fields({ agentId: identifier, role }), policy)],
]);
