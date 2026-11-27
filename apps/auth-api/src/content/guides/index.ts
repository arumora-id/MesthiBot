import type { ArticleBody } from "../body";
import { AgenticAIDefinition } from "./agentic-ai-definition";
import { AIAgentProductivity } from "./ai-agent-productivity";
import { AIAgentWorkflow } from "./ai-agent-workflow";
import { AIAgentWorkflows } from "./ai-agent-workflows";
import { AIAgentsExamples } from "./ai-agents-examples";
import { AIAgentsVsAgenticAI } from "./ai-agents-vs-agentic-ai";
import { AITeammatesVsAIChatbots } from "./ai-teammates-vs-ai-chatbots";
import { AIWorkspaceVsChat } from "./ai-workspace-vs-chat";
import { ImportGrokBotAgents } from "./import-grok-bot-agents";
import { ImportHermesAgents } from "./import-hermes-agents";
import { InstallMesthiBotVPS } from "./install-mesthibot-vps";
import { MesthiBot101 } from "./mesthibot-101";
import { MesthiBotHostedServers } from "./mesthibot-hosted-servers";
import { MesthiBotMarketplace } from "./mesthibot-marketplace";
import { WhatAreAIAgents } from "./what-are-ai-agents";
import { WtfIsMesthiBot } from "./wtf-is-mesthibot";

export const GUIDE_BODIES: Readonly<Record<string, ArticleBody>> = {
  "ai-agent-workflows": AIAgentWorkflows,
  "ai-agent-productivity": AIAgentProductivity,
  "ai-agent-workflow": AIAgentWorkflow,
  "ai-teammates-vs-ai-chatbots": AITeammatesVsAIChatbots,
  "ai-workspace-vs-chat": AIWorkspaceVsChat,
  "install-mesthibot-vps": InstallMesthiBotVPS,
  "import-hermes-agents": ImportHermesAgents,
  "import-grok-bot-agents": ImportGrokBotAgents,
  "ai-agents-examples": AIAgentsExamples,
  "ai-agents-vs-agentic-ai": AIAgentsVsAgenticAI,
  "agentic-ai-definition": AgenticAIDefinition,
  "what-are-ai-agents": WhatAreAIAgents,
  "mesthibot-101": MesthiBot101,
  "mesthibot-hosted-servers": MesthiBotHostedServers,
  "mesthibot-marketplace": MesthiBotMarketplace,
  "wtf-is-mesthibot": WtfIsMesthiBot,
};
