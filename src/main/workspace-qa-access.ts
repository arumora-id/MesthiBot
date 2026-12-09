import { agentToolPolicyOrLegacy, toolDecision, type WorkspaceTool } from "@mesthibot/contracts/agent-tool-policy";
import type { AgentSummary, QaItemDraft, QaStatus, WorkspaceQaState } from "@mesthibot/contracts/ipc";
import { sourceText } from "@mesthibot/i18n/source";
import { type WorkspaceQa, WorkspaceQaRefused } from "../backend/workspace-qa";
import { WorkspaceToolDenied } from "./workspace-changes-access";

export interface WorkspaceQaAccess {
  state(agentId: string): Promise<WorkspaceQaState>;
  save(agentId: string, item: QaItemDraft): Promise<WorkspaceQaState>;
  setStatus(agentId: string, itemId: string, status: QaStatus, note: string, tester: string): Promise<WorkspaceQaState>;
  remove(agentId: string, itemId: string): Promise<WorkspaceQaState>;
}

type QaAgent = Pick<AgentSummary, "id" | "workspacePath" | "toolPolicy">;

export function createWorkspaceQaAccess(qa: WorkspaceQa, listAgents: () => readonly QaAgent[]): WorkspaceQaAccess {
  function agentFor(agentId: string, tool: WorkspaceTool): QaAgent {
    const agent = listAgents().find((candidate) => candidate.id === agentId);
    if (!agent) throw new Error(sourceText("error.team.agentNotFound"));
    if (toolDecision(agentToolPolicyOrLegacy(agent.toolPolicy), tool) === "deny")
      throw new WorkspaceToolDenied(sourceText("error.agent.workspaceToolDenied"));
    return agent;
  }
  async function refused<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof WorkspaceQaRefused) throw new Error(error.message);
      throw error;
    }
  }
  return {
    state: (agentId) => refused(() => qa.state(agentFor(agentId, "files.read").workspacePath)),
    save: (agentId, item) => refused(() => qa.save(agentFor(agentId, "qa.run").workspacePath, item)),
    setStatus: (agentId, itemId, status, note, tester) =>
      refused(() => qa.setStatus(agentFor(agentId, "qa.run").workspacePath, itemId, status, note, tester)),
    remove: (agentId, itemId) => refused(() => qa.remove(agentFor(agentId, "qa.run").workspacePath, itemId)),
  };
}
