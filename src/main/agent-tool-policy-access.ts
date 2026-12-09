import { type AgentRole, type AgentToolPolicy, agentToolPolicyOrLegacy } from "@mesthibot/contracts/agent-tool-policy";
import type { AgentSummary, UpdateAgentInput } from "@mesthibot/contracts/ipc";
import { sourceText } from "@mesthibot/i18n/source";

export interface AgentToolPolicyAccess {
  get(agentId: string): AgentToolPolicy;
  set(agentId: string, role: AgentRole): Promise<AgentToolPolicy>;
}

export function createAgentToolPolicyAccess(
  listAgents: () => readonly Pick<AgentSummary, "id" | "toolPolicy">[],
  update: (input: Pick<UpdateAgentInput, "agentId" | "toolPolicy">) => Promise<unknown>,
): AgentToolPolicyAccess {
  function agentFor(agentId: string) {
    const agent = listAgents().find((candidate) => candidate.id === agentId);
    if (!agent) throw new Error(sourceText("error.team.agentNotFound"));
    return agent;
  }
  return {
    get(agentId) {
      return agentToolPolicyOrLegacy(agentFor(agentId).toolPolicy);
    },
    async set(agentId, role) {
      const current = agentToolPolicyOrLegacy(agentFor(agentId).toolPolicy);
      const next: AgentToolPolicy = current.overrides ? { role, overrides: current.overrides } : { role };
      await update({ agentId, toolPolicy: next });
      return agentToolPolicyOrLegacy(agentFor(agentId).toolPolicy);
    },
  };
}
