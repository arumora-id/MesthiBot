import { isDynamicRecord, isOneOf } from "./runtime-values";

export const AGENT_ROLES = ["chat", "developer", "reviewer", "custom"] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];

export const WORKSPACE_TOOLS = [
  "files.read",
  "files.write",
  "terminal",
  "preview",
  "qa.run",
  "database.read",
  "database.write",
  "editor",
  "publish",
] as const;
export type WorkspaceTool = (typeof WORKSPACE_TOOLS)[number];

export const TOOL_DECISIONS = ["allow", "ask", "deny"] as const;
export type ToolDecision = (typeof TOOL_DECISIONS)[number];

export interface AgentToolPolicy {
  role: AgentRole;
  overrides?: Partial<Record<WorkspaceTool, ToolDecision>>;
}

export const ALWAYS_ASK_TOOLS: ReadonlySet<WorkspaceTool> = new Set(["database.write", "publish"]);

export const ROLE_TOOL_DECISIONS: Readonly<Record<AgentRole, Readonly<Record<WorkspaceTool, ToolDecision>>>> = {
  chat: {
    "files.read": "allow",
    "files.write": "ask",
    terminal: "ask",
    preview: "allow",
    "qa.run": "ask",
    "database.read": "ask",
    "database.write": "deny",
    editor: "deny",
    publish: "deny",
  },
  developer: {
    "files.read": "allow",
    "files.write": "allow",
    terminal: "allow",
    preview: "allow",
    "qa.run": "allow",
    "database.read": "allow",
    "database.write": "ask",
    editor: "allow",
    publish: "ask",
  },
  reviewer: {
    "files.read": "allow",
    "files.write": "ask",
    terminal: "allow",
    preview: "allow",
    "qa.run": "allow",
    "database.read": "allow",
    "database.write": "deny",
    editor: "allow",
    publish: "deny",
  },
  custom: {
    "files.read": "allow",
    "files.write": "ask",
    terminal: "ask",
    preview: "allow",
    "qa.run": "ask",
    "database.read": "ask",
    "database.write": "ask",
    editor: "ask",
    publish: "ask",
  },
};

export const DEFAULT_NEW_AGENT_ROLE: AgentRole = "chat";

export const LEGACY_AGENT_TOOL_POLICY: AgentToolPolicy = { role: "custom" };

export function isAgentRole(value: unknown): value is AgentRole {
  return isOneOf(AGENT_ROLES, value);
}

export function isWorkspaceTool(value: unknown): value is WorkspaceTool {
  return isOneOf(WORKSPACE_TOOLS, value);
}

export function isToolDecision(value: unknown): value is ToolDecision {
  return isOneOf(TOOL_DECISIONS, value);
}

export function isAgentToolPolicy(value: unknown): value is AgentToolPolicy {
  if (!isDynamicRecord(value) || !isAgentRole(value.role)) return false;
  if (value.overrides === undefined) return true;
  if (!isDynamicRecord(value.overrides)) return false;
  return Object.entries(value.overrides).every(([tool, decision]) => isWorkspaceTool(tool) && isToolDecision(decision));
}

export function agentToolPolicyOrLegacy(value: unknown): AgentToolPolicy {
  return isAgentToolPolicy(value) ? value : LEGACY_AGENT_TOOL_POLICY;
}

export function toolDecision(policy: AgentToolPolicy, tool: WorkspaceTool): ToolDecision {
  const decision = policy.overrides?.[tool] ?? ROLE_TOOL_DECISIONS[policy.role][tool];
  if (decision === "allow" && ALWAYS_ASK_TOOLS.has(tool)) return "ask";
  return decision;
}

export function roleForSoftwareBuilder(buildsSoftware: boolean): AgentRole {
  return buildsSoftware ? "developer" : DEFAULT_NEW_AGENT_ROLE;
}
