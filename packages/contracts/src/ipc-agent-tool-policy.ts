import { type AgentRole, type AgentToolPolicy, isAgentRole, isAgentToolPolicy } from "./agent-tool-policy";
import { INPUT_LIMITS } from "./input-limits";
import { isDynamicRecord, isString } from "./runtime-values";

export interface SetAgentRoleInput {
  agentId: string;
  role: AgentRole;
}

export function parseSetAgentRoleInput(value: unknown): SetAgentRoleInput {
  if (
    !isDynamicRecord(value) ||
    !isString(value.agentId) ||
    value.agentId.length === 0 ||
    value.agentId.length > INPUT_LIMITS.identifier ||
    !isAgentRole(value.role)
  )
    throw new Error("Invalid agent role request.");
  return { agentId: value.agentId, role: value.role };
}

export function decodeAgentRolePolicy(value: unknown): AgentToolPolicy {
  if (!isDynamicRecord(value) || !isAgentRole(value.role)) throw new Error("Invalid agent role response.");
  return isAgentToolPolicy(value)
    ? { role: value.role, ...(value.overrides ? { overrides: value.overrides } : {}) }
    : { role: value.role };
}
