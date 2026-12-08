import { agentToolPolicyOrLegacy, toolDecision, type WorkspaceTool } from "@mesthibot/contracts/agent-tool-policy";
import {
  type AgentSummary,
  parseWorkspaceCommitInput,
  parseWorkspaceFileDiffInput,
  parseWorkspaceUndoInput,
} from "@mesthibot/contracts/ipc";
import { sourceText } from "@mesthibot/i18n/source";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { WorkspaceChanges } from "../../backend/workspace-changes";
import { parseAgentId } from "./agent-inputs";
import type { IpcGroupHandlers } from "./define-ipc-group";
import { scopedHandler } from "./scoped-handler";

export interface WorkspaceChangesIpcDependencies {
  changes: WorkspaceChanges;
  listAgents: () => readonly AgentSummary[];
}

export function workspaceChangesIpcHandlers({
  changes,
  listAgents,
}: WorkspaceChangesIpcDependencies): Pick<IpcGroupHandlers, "workspaceChanges"> {
  function agentFor(agentId: string, tool: WorkspaceTool): AgentSummary {
    const agent = listAgents().find((candidate) => candidate.id === agentId);
    if (!agent) throw new Error(sourceText("error.team.agentNotFound"));
    if (toolDecision(agentToolPolicyOrLegacy(agent.toolPolicy), tool) === "deny")
      throw new Error(sourceText("error.agent.workspaceToolDenied"));
    return agent;
  }
  function remoteUnsupported(): never {
    throw new Error(sourceText("error.team.workspaceChangesUnsupported"));
  }

  return {
    workspaceChanges: {
      latestWorkspaceChanges: scopedHandler(parseAgentId, {
        local: (agentId) => {
          const agent = agentFor(agentId, "files.read");
          return runCauseEffect(changes.latestChanges(agent.id, agent.workspacePath));
        },
        remote: remoteUnsupported,
      }),
      workspaceFileDiff: scopedHandler(parseWorkspaceFileDiffInput, {
        local: ({ agentId, path }) => {
          const agent = agentFor(agentId, "files.read");
          return runCauseEffect(changes.fileDiff(agent.id, agent.workspacePath, path));
        },
        remote: remoteUnsupported,
      }),
      undoWorkspaceTurn: scopedHandler(parseWorkspaceUndoInput, {
        local: async ({ agentId, turnId }) => {
          const agent = agentFor(agentId, "files.write");
          const restored = await runCauseEffect(changes.undoTurn(agent.id, agent.workspacePath, turnId));
          return { restored };
        },
        remote: remoteUnsupported,
      }),
      commitWorkspace: scopedHandler(parseWorkspaceCommitInput, {
        local: async ({ agentId, message }) => {
          const agent = agentFor(agentId, "files.write");
          const commit = await runCauseEffect(changes.commitWorkspace(agent.workspacePath, message));
          return { commit };
        },
        remote: remoteUnsupported,
      }),
    },
  };
}
