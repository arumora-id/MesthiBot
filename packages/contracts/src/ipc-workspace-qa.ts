import { INPUT_LIMITS } from "./input-limits";
import { isDynamicRecord, isOneOf, isString } from "./runtime-values";

export const QA_STATUSES = ["untested", "passed", "failed", "waived"] as const;
export type QaStatus = (typeof QA_STATUSES)[number];

export const QA_LIMITS = { items: 500, title: 200, text: 4_000, tester: 120 } as const;

export interface QaItem {
  id: string;
  title: string;
  steps: string;
  expected: string;
  status: QaStatus;
  tester: string | null;
  note: string;
  updatedAt: string;
}

export interface QaGate {
  total: number;
  passed: number;
  failed: number;
  untested: number;
  waived: number;
  ready: boolean;
}

export interface WorkspaceQaState {
  items: QaItem[];
  gate: QaGate;
}

export interface QaItemDraft {
  id: string;
  title: string;
  steps: string;
  expected: string;
}

export interface SaveQaItemInput {
  agentId: string;
  item: QaItemDraft;
}

export interface SetQaStatusInput {
  agentId: string;
  itemId: string;
  status: QaStatus;
  note: string;
}

export interface QaItemRef {
  agentId: string;
  itemId: string;
}

function bounded(value: unknown, limit: number): value is string {
  return isString(value) && value.length <= limit;
}

function identifier(value: unknown): value is string {
  return isString(value) && value.length > 0 && value.length <= INPUT_LIMITS.identifier;
}

export function isQaItem(value: unknown): value is QaItem {
  return (
    isDynamicRecord(value) &&
    identifier(value.id) &&
    bounded(value.title, QA_LIMITS.title) &&
    value.title.trim().length > 0 &&
    bounded(value.steps, QA_LIMITS.text) &&
    bounded(value.expected, QA_LIMITS.text) &&
    isOneOf(QA_STATUSES, value.status) &&
    (value.tester === null || bounded(value.tester, QA_LIMITS.tester)) &&
    bounded(value.note, QA_LIMITS.text) &&
    isString(value.updatedAt)
  );
}

export function copyQaItem(value: QaItem): QaItem {
  return {
    id: value.id,
    title: value.title,
    steps: value.steps,
    expected: value.expected,
    status: value.status,
    tester: value.tester,
    note: value.note,
    updatedAt: value.updatedAt,
  };
}

export function qaGate(items: readonly QaItem[]): QaGate {
  const count = (status: QaStatus) => items.filter((item) => item.status === status).length;
  const failed = count("failed");
  const untested = count("untested");
  return {
    total: items.length,
    passed: count("passed"),
    failed,
    untested,
    waived: count("waived"),
    ready: failed === 0 && untested === 0,
  };
}

export function decodeWorkspaceQaState(value: unknown): WorkspaceQaState {
  if (!isDynamicRecord(value) || !Array.isArray(value.items) || !value.items.every(isQaItem))
    throw new Error("Invalid QA response.");
  const items = value.items.map(copyQaItem);
  return { items, gate: qaGate(items) };
}

function agentIdOf(value: unknown): string {
  if (!isDynamicRecord(value) || !identifier(value.agentId)) throw new Error("Invalid agent.");
  return value.agentId;
}

export function parseSaveQaItemInput(value: unknown): SaveQaItemInput {
  const agentId = agentIdOf(value);
  const item = isDynamicRecord(value) ? value.item : undefined;
  if (
    !isDynamicRecord(item) ||
    !identifier(item.id) ||
    !bounded(item.title, QA_LIMITS.title) ||
    item.title.trim().length === 0 ||
    !bounded(item.steps, QA_LIMITS.text) ||
    !bounded(item.expected, QA_LIMITS.text)
  )
    throw new Error("Invalid QA item.");
  return { agentId, item: { id: item.id, title: item.title.trim(), steps: item.steps, expected: item.expected } };
}

export function parseSetQaStatusInput(value: unknown): SetQaStatusInput {
  const agentId = agentIdOf(value);
  if (
    !isDynamicRecord(value) ||
    !identifier(value.itemId) ||
    !isOneOf(QA_STATUSES, value.status) ||
    !bounded(value.note, QA_LIMITS.text)
  )
    throw new Error("Invalid QA status.");
  return { agentId, itemId: value.itemId, status: value.status, note: value.note };
}

export function parseQaItemRef(value: unknown): QaItemRef {
  const agentId = agentIdOf(value);
  if (!isDynamicRecord(value) || !identifier(value.itemId)) throw new Error("Invalid QA item.");
  return { agentId, itemId: value.itemId };
}
