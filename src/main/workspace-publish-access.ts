import { agentToolPolicyOrLegacy, toolDecision, type WorkspaceTool } from "@mesthibot/contracts/agent-tool-policy";
import {
  type AgentSummary,
  type PublishKey,
  type PublishRecord,
  type PublishTarget,
  type VaultSecretRequest,
  type VaultState,
  vaultItemAllows,
  type WorkspacePublishState,
} from "@mesthibot/contracts/ipc";
import { sourceText } from "@mesthibot/i18n/source";
import { type WorkspacePublish, WorkspacePublishRefused } from "../backend/workspace-publish";
import { WorkspaceToolDenied } from "./workspace-changes-access";

export interface WorkspacePublishAccess {
  state(agentId: string): Promise<WorkspacePublishState>;
  setTarget(agentId: string, target: PublishTarget | null): Promise<WorkspacePublishState>;
  publish(agentId: string): Promise<PublishRecord>;
}

interface PublishVault {
  state(): VaultState;
  reveal(request: VaultSecretRequest): string;
}

type PublishAgent = Pick<AgentSummary, "id" | "workspacePath" | "toolPolicy">;

export function createWorkspacePublishAccess(
  publisher: WorkspacePublish,
  vault: PublishVault,
  listAgents: () => readonly PublishAgent[],
  qaGate?: (workspacePath: string) => Promise<{ total: number; ready: boolean }>,
): WorkspacePublishAccess {
  function agentFor(agentId: string, tool: WorkspaceTool): PublishAgent {
    const agent = listAgents().find((candidate) => candidate.id === agentId);
    if (!agent) throw new Error(sourceText("error.team.agentNotFound"));
    if (toolDecision(agentToolPolicyOrLegacy(agent.toolPolicy), tool) === "deny")
      throw new WorkspaceToolDenied(sourceText("error.agent.workspaceToolDenied"));
    return agent;
  }
  function keys(agentId: string): PublishKey[] {
    const state = vault.state();
    if (state.status !== "ready") return [];
    return state.items.flatMap((item) =>
      item.kind === "apiKey" && item.hasKey && vaultItemAllows(item, agentId) ? [{ id: item.id, name: item.name }] : [],
    );
  }
  async function state(agentId: string): Promise<WorkspacePublishState> {
    const agent = agentFor(agentId, "files.read");
    return {
      target: await publisher.target(agent.id),
      history: await publisher.history(agent.id),
      keys: keys(agent.id),
    };
  }
  return {
    state,
    async setTarget(agentId, target) {
      const agent = agentFor(agentId, "publish");
      if (target && !keys(agent.id).some((key) => key.id === target.keyId))
        throw new Error(sourceText("error.agent.publishKeyMissing"));
      await publisher.setTarget(agent.id, target);
      return state(agent.id);
    },
    async publish(agentId) {
      const agent = agentFor(agentId, "publish");
      const target = await publisher.target(agent.id);
      if (!target) throw new Error(sourceText("error.agent.publishNoTarget"));
      if (!keys(agent.id).some((key) => key.id === target.keyId))
        throw new Error(sourceText("error.agent.publishKeyMissing"));
      const gate = qaGate ? await qaGate(agent.workspacePath).catch(() => null) : null;
      if (gate && gate.total > 0 && !gate.ready) throw new Error(sourceText("error.agent.publishQaBlocked"));
      const token = vault.reveal({ id: target.keyId, field: "key" });
      try {
        return await publisher.publish(agent.id, agent.workspacePath, token);
      } catch (error) {
        if (error instanceof WorkspacePublishRefused) throw new Error(sourceText(error.reason));
        throw error;
      }
    },
  };
}
