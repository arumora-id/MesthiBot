import { decodeAgentRolePolicy, parseSetAgentRoleInput } from "@mesthibot/contracts/ipc";
import {
  AGENT_TOOL_POLICY_CAPABILITY,
  AGENT_TOOL_POLICY_ROUTES,
} from "@mesthibot/contracts/team-protocol/agent-tool-policy-v1";
import type { TeamCurrentCapability } from "@mesthibot/contracts/team-protocol/current";
import { sourceText } from "@mesthibot/i18n/source";
import type { Effect } from "effect";
import { runCauseEffect } from "../../backend/effect-boundary";
import type { AgentToolPolicyAccess } from "../agent-tool-policy-access";
import type { ResponseDecoder } from "../remote-host-decoding";
import type { RemoteRequestInit } from "../remote-server-client";
import type { RemoteWorkflowError } from "../remote-service-effects";
import { parseAgentId } from "./agent-inputs";
import type { IpcGroupHandlers } from "./define-ipc-group";
import { scopedHandler } from "./scoped-handler";

interface AgentToolPolicyRemoteServers {
  supportsCapability(serverId: string, capability: TeamCurrentCapability): boolean;
  request<T>(
    serverId: string,
    path: string,
    decoder: ResponseDecoder<T>,
    init?: RemoteRequestInit,
  ): Effect.Effect<T, RemoteWorkflowError>;
}

export function agentToolPolicyIpcHandlers({
  access,
  remoteServers,
}: {
  access: AgentToolPolicyAccess;
  remoteServers: AgentToolPolicyRemoteServers;
}): Pick<IpcGroupHandlers, "agentToolPolicy"> {
  function remote<T>(serverId: string, path: string, decoder: ResponseDecoder<T>, body: unknown): Promise<T> {
    if (!remoteServers.supportsCapability(serverId, AGENT_TOOL_POLICY_CAPABILITY))
      throw new Error(sourceText("error.agent.toolPolicyLocalOnly"));
    return runCauseEffect(remoteServers.request(serverId, path, decoder, { method: "POST", body }));
  }
  return {
    agentToolPolicy: {
      agentToolPolicy: scopedHandler(parseAgentId, {
        local: async (agentId) => access.get(agentId),
        remote: (agentId, serverId) =>
          remote(serverId, AGENT_TOOL_POLICY_ROUTES.get, decodeAgentRolePolicy, { agentId }),
      }),
      setAgentRole: scopedHandler(parseSetAgentRoleInput, {
        local: ({ agentId, role }) => access.set(agentId, role),
        remote: (input, serverId) => remote(serverId, AGENT_TOOL_POLICY_ROUTES.set, decodeAgentRolePolicy, input),
      }),
    },
  };
}
