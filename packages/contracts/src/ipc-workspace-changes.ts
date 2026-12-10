import { INPUT_LIMITS } from "./input-limits";
import { isBoolean, isDynamicRecord, isOneOf, isString } from "./runtime-values";

export const WORKSPACE_CHANGE_STATUSES = ["added", "modified", "deleted"] as const;
export type WorkspaceChangeStatus = (typeof WORKSPACE_CHANGE_STATUSES)[number];

export interface WorkspaceChangedFile {
  path: string;
  status: WorkspaceChangeStatus;
  added?: number | undefined;
  removed?: number | undefined;
}

export interface WorkspaceTurnSummary {
  turnId: string;
  startedAt: string;
}

export interface WorkspaceTurnInput {
  agentId: string;
  turnId: string;
}

export interface WorkspaceTurnFileDiffInput {
  agentId: string;
  turnId: string;
  path: string;
}

export interface WorkspaceTurnChanges {
  agentId: string;
  turnId: string;
  startedAt: string;
  files: WorkspaceChangedFile[];
  truncated: boolean;
  committable: boolean;
}

export interface WorkspaceFileDiffInput {
  agentId: string;
  path: string;
}

export interface WorkspaceUndoInput {
  agentId: string;
  turnId: string;
}

export interface WorkspaceCommitInput {
  agentId: string;
  message: string;
}

export interface WorkspaceUndoResult {
  restored: number;
}

export interface WorkspaceCommitResult {
  commit: string | null;
}

const MAX_COMMIT_MESSAGE = 500;

function isOptionalCount(value: unknown): boolean {
  return value === undefined || (typeof value === "number" && Number.isInteger(value) && value >= 0);
}

function isWorkspaceChangedFile(value: unknown): value is WorkspaceChangedFile {
  return (
    isDynamicRecord(value) &&
    isString(value.path) &&
    isOneOf(WORKSPACE_CHANGE_STATUSES, value.status) &&
    isOptionalCount(value.added) &&
    isOptionalCount(value.removed)
  );
}

export function decodeWorkspaceTurns(value: unknown): WorkspaceTurnSummary[] {
  if (
    !Array.isArray(value) ||
    !value.every((turn) => isDynamicRecord(turn) && isString(turn.turnId) && isString(turn.startedAt))
  )
    throw new Error("Invalid workspace turns response.");
  return value.map((turn) => ({ turnId: turn.turnId, startedAt: turn.startedAt }));
}

export function decodeWorkspaceTurnChanges(value: unknown): WorkspaceTurnChanges | null {
  if (value === null) return null;
  if (
    !isDynamicRecord(value) ||
    !isString(value.agentId) ||
    !isString(value.turnId) ||
    !isString(value.startedAt) ||
    !Array.isArray(value.files) ||
    !value.files.every(isWorkspaceChangedFile) ||
    !isBoolean(value.truncated) ||
    !isBoolean(value.committable)
  ) {
    throw new Error("Invalid workspace changes response.");
  }
  return {
    agentId: value.agentId,
    turnId: value.turnId,
    startedAt: value.startedAt,
    files: value.files.map((file) => ({
      path: file.path,
      status: file.status,
      ...(file.added === undefined ? {} : { added: file.added }),
      ...(file.removed === undefined ? {} : { removed: file.removed }),
    })),
    truncated: value.truncated,
    committable: value.committable,
  };
}

export function decodeWorkspaceFileDiff(value: unknown): string {
  if (!isString(value)) throw new Error("Invalid workspace diff response.");
  return value;
}

export function decodeWorkspaceUndoResult(value: unknown): WorkspaceUndoResult {
  if (!isDynamicRecord(value) || typeof value.restored !== "number") throw new Error("Invalid undo response.");
  return { restored: value.restored };
}

export function decodeWorkspaceCommitResult(value: unknown): WorkspaceCommitResult {
  if (!isDynamicRecord(value) || !(value.commit === null || isString(value.commit)))
    throw new Error("Invalid commit response.");
  return { commit: value.commit };
}

function requireIdentifier(value: unknown, label: string): string {
  if (!isString(value) || value.length === 0 || value.length > INPUT_LIMITS.identifier)
    throw new Error(`Invalid ${label}.`);
  return value;
}

export function parseWorkspaceFileDiffInput(value: unknown): WorkspaceFileDiffInput {
  if (!isDynamicRecord(value)) throw new Error("Invalid workspace diff request.");
  const path = value.path;
  if (!isString(path) || path.length === 0 || path.length > 4096 || path.includes("\0"))
    throw new Error("Invalid workspace path.");
  return { agentId: requireIdentifier(value.agentId, "agent"), path };
}

export function parseWorkspaceUndoInput(value: unknown): WorkspaceUndoInput {
  if (!isDynamicRecord(value)) throw new Error("Invalid undo request.");
  return { agentId: requireIdentifier(value.agentId, "agent"), turnId: requireIdentifier(value.turnId, "turn") };
}

export function parseWorkspaceCommitInput(value: unknown): WorkspaceCommitInput {
  if (!isDynamicRecord(value) || !isString(value.message) || value.message.length > MAX_COMMIT_MESSAGE)
    throw new Error("Invalid commit request.");
  return { agentId: requireIdentifier(value.agentId, "agent"), message: value.message };
}

export function parseWorkspaceTurnInput(value: unknown): WorkspaceTurnInput {
  if (!isDynamicRecord(value)) throw new Error("Invalid workspace turn request.");
  return { agentId: requireIdentifier(value.agentId, "agent"), turnId: requireIdentifier(value.turnId, "turn") };
}

export function parseWorkspaceTurnFileDiffInput(value: unknown): WorkspaceTurnFileDiffInput {
  const { agentId, path } = parseWorkspaceFileDiffInput(value);
  return { ...parseWorkspaceTurnInput(value), agentId, path };
}
