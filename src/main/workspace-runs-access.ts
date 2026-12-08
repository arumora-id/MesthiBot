import { agentToolPolicyOrLegacy, toolDecision } from "@mesthibot/contracts/agent-tool-policy";
import type { AgentSummary, WorkspaceRun, WorkspaceRunsState } from "@mesthibot/contracts/ipc";
import { sourceText } from "@mesthibot/i18n/source";
import { runCauseEffect } from "../backend/effect-boundary";
import type { WorkspaceRuns } from "../backend/workspace-runs";
import { WorkspaceToolDenied } from "./workspace-changes-access";

export interface WorkspaceRunsAccess {
  state(agentId: string): Promise<WorkspaceRunsState>;
  start(agentId: string, scriptId: string): Promise<WorkspaceRun>;
  stop(agentId: string, runId: string): Promise<boolean>;
  log(agentId: string, runId: string): Promise<string>;
}

type RunAgent = Pick<AgentSummary, "id" | "workspacePath" | "toolPolicy">;

export function createWorkspaceRunsAccess(
  runs: WorkspaceRuns,
  listAgents: () => readonly RunAgent[],
): WorkspaceRunsAccess {
  function agentFor(agentId: string): RunAgent {
    const agent = listAgents().find((candidate) => candidate.id === agentId);
    if (!agent) throw new Error(sourceText("error.team.agentNotFound"));
    if (toolDecision(agentToolPolicyOrLegacy(agent.toolPolicy), "terminal") === "deny")
      throw new WorkspaceToolDenied(sourceText("error.agent.workspaceToolDenied"));
    return agent;
  }
  function ownedRun(agentId: string, runId: string): RunAgent {
    const agent = agentFor(agentId);
    if (!runs.ownsRun(agent.id, runId)) throw new Error(sourceText("error.agent.workspaceRunNotFound"));
    return agent;
  }
  return {
    async state(agentId) {
      const agent = agentFor(agentId);
      const scripts = await runCauseEffect(runs.listScripts(agent.workspacePath));
      await runCauseEffect(runs.refreshPorts(agent.id));
      return { scripts, runs: runs.runs(agent.id) };
    },
    async start(agentId, scriptId) {
      const agent = agentFor(agentId);
      return runCauseEffect(runs.start(agent.id, agent.workspacePath, scriptId));
    },
    async stop(agentId, runId) {
      ownedRun(agentId, runId);
      return runCauseEffect(runs.stop(runId));
    },
    async log(agentId, runId) {
      ownedRun(agentId, runId);
      return runCauseEffect(runs.readLog(runId));
    },
  };
}
