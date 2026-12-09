import { INPUT_LIMITS } from "./input-limits";
import { isDynamicRecord, isOneOf, isString } from "./runtime-values";

export const PUBLISH_STATUSES = ["running", "succeeded", "failed"] as const;
export type PublishStatus = (typeof PUBLISH_STATUSES)[number];

export interface PublishTarget {
  kind: "cloudflare-pages";
  accountId: string;
  project: string;
  branch: string;
  directory: string;
  keyId: string;
}

export interface PublishRecord {
  id: string;
  status: PublishStatus;
  startedAt: string;
  endedAt: string | null;
  url: string | null;
  error: string | null;
  files: number | null;
  project: string;
}

export interface PublishKey {
  id: string;
  name: string;
}

export interface WorkspacePublishState {
  target: PublishTarget | null;
  history: PublishRecord[];
  keys: PublishKey[];
}

export interface SetPublishTargetInput {
  agentId: string;
  target: PublishTarget | null;
}

const ACCOUNT_ID = /^[0-9a-f]{32}$/u;
const PROJECT = /^[a-z0-9][a-z0-9-]{0,57}$/u;
const BRANCH = /^[A-Za-z0-9._/-]{1,100}$/u;
const DIRECTORY = /^[A-Za-z0-9._/ -]{1,300}$/u;

export function isPublishDirectory(value: unknown): value is string {
  if (!isString(value) || !DIRECTORY.test(value) || value.startsWith("/")) return false;
  return value.split("/").every((part) => part !== ".." && part.trim() === part);
}

export function isPublishTarget(value: unknown): value is PublishTarget {
  return (
    isDynamicRecord(value) &&
    value.kind === "cloudflare-pages" &&
    isString(value.accountId) &&
    ACCOUNT_ID.test(value.accountId) &&
    isString(value.project) &&
    PROJECT.test(value.project) &&
    isString(value.branch) &&
    BRANCH.test(value.branch) &&
    isPublishDirectory(value.directory) &&
    isString(value.keyId) &&
    value.keyId.length > 0 &&
    value.keyId.length <= INPUT_LIMITS.identifier
  );
}

function publishTarget(value: PublishTarget): PublishTarget {
  return {
    kind: value.kind,
    accountId: value.accountId,
    project: value.project,
    branch: value.branch,
    directory: value.directory,
    keyId: value.keyId,
  };
}

function isPublishRecord(value: unknown): value is PublishRecord {
  return (
    isDynamicRecord(value) &&
    isString(value.id) &&
    isOneOf(PUBLISH_STATUSES, value.status) &&
    isString(value.startedAt) &&
    (value.endedAt === null || isString(value.endedAt)) &&
    (value.url === null || isString(value.url)) &&
    (value.error === null || isString(value.error)) &&
    (value.files === null || typeof value.files === "number") &&
    isString(value.project)
  );
}

function isPublishKey(value: unknown): value is PublishKey {
  return isDynamicRecord(value) && isString(value.id) && isString(value.name);
}

export function decodePublishRecord(value: unknown): PublishRecord {
  if (!isPublishRecord(value)) throw new Error("Invalid publish response.");
  return { ...value };
}

export function decodeWorkspacePublishState(value: unknown): WorkspacePublishState {
  if (
    !isDynamicRecord(value) ||
    !(value.target === null || isPublishTarget(value.target)) ||
    !Array.isArray(value.history) ||
    !value.history.every(isPublishRecord) ||
    !Array.isArray(value.keys) ||
    !value.keys.every(isPublishKey)
  )
    throw new Error("Invalid publish state response.");
  return {
    target: value.target === null ? null : publishTarget(value.target),
    history: value.history.map((record) => ({ ...record })),
    keys: value.keys.map((key) => ({ id: key.id, name: key.name })),
  };
}

export function parseSetPublishTargetInput(value: unknown): SetPublishTargetInput {
  if (!isDynamicRecord(value) || !isString(value.agentId) || value.agentId.length === 0)
    throw new Error("Invalid publish target request.");
  if (value.target !== null && !isPublishTarget(value.target)) throw new Error("Invalid publish target.");
  return { agentId: value.agentId, target: value.target === null ? null : publishTarget(value.target) };
}
