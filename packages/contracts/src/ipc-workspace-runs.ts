import { INPUT_LIMITS } from "./input-limits";
import { isBoolean, isDynamicRecord, isOneOf, isString } from "./runtime-values";

export const WORKSPACE_SCRIPT_SOURCES = ["package.json", "Makefile", "composer.json", "dotnet"] as const;
export type WorkspaceScriptSource = (typeof WORKSPACE_SCRIPT_SOURCES)[number];

export const WORKSPACE_RUN_STATUSES = ["running", "succeeded", "failed", "stopped"] as const;
export type WorkspaceRunStatus = (typeof WORKSPACE_RUN_STATUSES)[number];

export interface WorkspaceScript {
  id: string;
  label: string;
  command: string;
  source: WorkspaceScriptSource;
}

export interface WorkspaceRun {
  runId: string;
  agentId: string;
  scriptId: string;
  command: string;
  status: WorkspaceRunStatus;
  exitCode: number | null;
  startedAt: string;
  endedAt: string | null;
  ports: number[];
}

export interface WorkspaceRunsState {
  scripts: WorkspaceScript[];
  runs: WorkspaceRun[];
}

export interface WorkspaceRunStartInput {
  agentId: string;
  scriptId: string;
}

export interface WorkspaceRunInput {
  agentId: string;
  runId: string;
}

export interface WorkspaceRunStopResult {
  stopped: boolean;
}

const MAX_SCRIPT_ID = 200;

function isWorkspaceScript(value: unknown): value is WorkspaceScript {
  return (
    isDynamicRecord(value) &&
    isString(value.id) &&
    isString(value.label) &&
    isString(value.command) &&
    isOneOf(WORKSPACE_SCRIPT_SOURCES, value.source)
  );
}

function isWorkspaceRun(value: unknown): value is WorkspaceRun {
  return (
    isDynamicRecord(value) &&
    isString(value.runId) &&
    isString(value.agentId) &&
    isString(value.scriptId) &&
    isString(value.command) &&
    isOneOf(WORKSPACE_RUN_STATUSES, value.status) &&
    (value.exitCode === null || typeof value.exitCode === "number") &&
    isString(value.startedAt) &&
    (value.endedAt === null || isString(value.endedAt)) &&
    Array.isArray(value.ports) &&
    value.ports.every((port) => Number.isInteger(port) && port > 0 && port < 65_536)
  );
}

export function decodeWorkspaceRun(value: unknown): WorkspaceRun {
  if (!isWorkspaceRun(value)) throw new Error("Invalid workspace run response.");
  return { ...value, ports: [...value.ports] };
}

export function decodeWorkspaceRunsState(value: unknown): WorkspaceRunsState {
  if (
    !isDynamicRecord(value) ||
    !Array.isArray(value.scripts) ||
    !value.scripts.every(isWorkspaceScript) ||
    !Array.isArray(value.runs) ||
    !value.runs.every(isWorkspaceRun)
  )
    throw new Error("Invalid workspace runs response.");
  return { scripts: value.scripts, runs: value.runs };
}

export function decodeWorkspaceRunLog(value: unknown): string {
  if (!isString(value)) throw new Error("Invalid workspace run log response.");
  return value;
}

export function decodeWorkspaceRunStopResult(value: unknown): WorkspaceRunStopResult {
  if (!isDynamicRecord(value) || !isBoolean(value.stopped)) throw new Error("Invalid stop response.");
  return { stopped: value.stopped };
}

function requireIdentifier(value: unknown, label: string, limit: number = INPUT_LIMITS.identifier): string {
  if (!isString(value) || value.length === 0 || value.length > limit) throw new Error(`Invalid ${label}.`);
  return value;
}

export function parseWorkspaceRunStartInput(value: unknown): WorkspaceRunStartInput {
  if (!isDynamicRecord(value)) throw new Error("Invalid run request.");
  return {
    agentId: requireIdentifier(value.agentId, "agent"),
    scriptId: requireIdentifier(value.scriptId, "script", MAX_SCRIPT_ID),
  };
}

export function parseWorkspaceRunInput(value: unknown): WorkspaceRunInput {
  if (!isDynamicRecord(value)) throw new Error("Invalid run request.");
  return { agentId: requireIdentifier(value.agentId, "agent"), runId: requireIdentifier(value.runId, "run") };
}
