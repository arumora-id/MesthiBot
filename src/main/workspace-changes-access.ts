import { agentToolPolicyOrLegacy, toolDecision, type WorkspaceTool } from "@mesthibot/contracts/agent-tool-policy";
import type { AgentSummary, WorkspaceTurnChanges, WorkspaceTurnSummary } from "@mesthibot/contracts/ipc";
import { sourceText } from "@mesthibot/i18n/source";
import { runCauseEffect } from "../backend/effect-boundary";
import type { WorkspaceChanges } from "../backend/workspace-changes";

export interface WorkspaceChangesAccess {
  latest(agentId: string): Promise<WorkspaceTurnChanges | null>;
  diff(agentId: string, path: string): Promise<string>;
  undo(agentId: string, turnId: string): Promise<number>;
  commit(agentId: string, message: string): Promise<string | null>;
  turns(agentId: string): Promise<WorkspaceTurnSummary[]>;
  turn(agentId: string, turnId: string): Promise<WorkspaceTurnChanges | null>;
  turnDiff(agentId: string, turnId: string, path: string): Promise<string>;
}

export class WorkspaceToolDenied extends Error {}

export function createWorkspaceChangesAccess(
  changes: WorkspaceChanges,
  listAgents: () => readonly AgentSummary[],
): WorkspaceChangesAccess {
  function agentFor(agentId: string, tool: WorkspaceTool): AgentSummary {
    const agent = listAgents().find((candidate) => candidate.id === agentId);
    if (!agent) throw new Error(sourceText("error.team.agentNotFound"));
    if (toolDecision(agentToolPolicyOrLegacy(agent.toolPolicy), tool) === "deny")
      throw new WorkspaceToolDenied(sourceText("error.agent.workspaceToolDenied"));
    return agent;
  }
  return {
    latest(agentId) {
      const agent = agentFor(agentId, "files.read");
      return runCauseEffect(changes.latestChanges(agent.id, agent.workspacePath));
    },
    diff(agentId, path) {
      const agent = agentFor(agentId, "files.read");
      return runCauseEffect(changes.fileDiff(agent.id, agent.workspacePath, path));
    },
    undo(agentId, turnId) {
      const agent = agentFor(agentId, "files.write");
      return runCauseEffect(changes.undoTurn(agent.id, agent.workspacePath, turnId));
    },
    commit(agentId, message) {
      const agent = agentFor(agentId, "files.write");
      return runCauseEffect(changes.commitWorkspace(agent.workspacePath, message));
    },
    turns(agentId) {
      const agent = agentFor(agentId, "files.read");
      return runCauseEffect(changes.turnList(agent.id));
    },
    turn(agentId, turnId) {
      const agent = agentFor(agentId, "files.read");
      return runCauseEffect(changes.turnChanges(agent.id, agent.workspacePath, turnId));
    },
    turnDiff(agentId, turnId, path) {
      const agent = agentFor(agentId, "files.read");
      return runCauseEffect(changes.turnFileDiff(agent.id, agent.workspacePath, turnId, path));
    },
  };
}
