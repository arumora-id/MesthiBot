import type {
  WorkspaceRun,
  WorkspaceRunInput,
  WorkspaceRunStartInput,
  WorkspaceRunStopResult,
  WorkspaceRunsState,
} from "@mesthibot/contracts/ipc";
import { createEffect, createSignal, untrack } from "solid-js";

export interface WorkspaceRunsApi {
  workspaceRunsState(agentId: string): Promise<WorkspaceRunsState>;
  startWorkspaceRun(input: WorkspaceRunStartInput): Promise<WorkspaceRun>;
  stopWorkspaceRun(input: WorkspaceRunInput): Promise<WorkspaceRunStopResult>;
  workspaceRunLog(input: WorkspaceRunInput): Promise<string>;
}

interface WorkspaceRunsControllerOptions {
  api: () => WorkspaceRunsApi | null;
  agentId: () => string | null;
  shown: () => boolean;
}

const POLL_MS = 1_500;

export function createWorkspaceRunsController(options: WorkspaceRunsControllerOptions) {
  const [state, setState] = createSignal<WorkspaceRunsState | undefined>(undefined);
  const [error, setError] = createSignal<string | null>(null);
  const [selectedRunId, setSelectedRunId] = createSignal<string | null>(null);
  const [log, setLog] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);

  const failure = (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause));

  function loadLog(agentId: string, runId: string): void {
    const api = options.api();
    if (!api) return;
    void api.workspaceRunLog({ agentId, runId }).then((text) => {
      if (untrack(selectedRunId) === runId && untrack(options.agentId) === agentId) setLog(text);
    }, failure);
  }

  function refresh(): void {
    const api = options.api();
    const agentId = untrack(options.agentId);
    if (!api || !agentId) return;
    void api.workspaceRunsState(agentId).then((next) => {
      if (untrack(options.agentId) !== agentId) return;
      setState(next);
      setError(null);
      const runId = untrack(selectedRunId);
      if (runId) loadLog(agentId, runId);
    }, failure);
  }

  const anyRunning = () => state()?.runs.some((run) => run.status === "running") ?? false;

  createEffect(
    () => (options.shown() ? options.agentId() : null),
    (agentId) => {
      if (!agentId) return;
      setState(undefined);
      setSelectedRunId(null);
      setLog(null);
      refresh();
    },
  );

  createEffect(
    () => options.shown() && anyRunning(),
    (polling) => {
      if (!polling) return;
      const timer = window.setInterval(refresh, POLL_MS);
      return () => window.clearInterval(timer);
    },
  );

  function select(runId: string): void {
    const agentId = untrack(options.agentId);
    if (!agentId) return;
    setSelectedRunId(runId);
    setLog(null);
    loadLog(agentId, runId);
  }

  function operate(operation: (api: WorkspaceRunsApi, agentId: string) => Promise<unknown>): void {
    const api = options.api();
    const agentId = untrack(options.agentId);
    if (!api || !agentId) return;
    setBusy(true);
    setError(null);
    void operation(api, agentId)
      .then(() => refresh(), failure)
      .finally(() => setBusy(false));
  }

  return {
    state,
    error,
    selectedRunId,
    log,
    busy,
    refresh,
    select,
    start: (scriptId: string) =>
      operate(async (api, agentId) => {
        const run = await api.startWorkspaceRun({ agentId, scriptId });
        setSelectedRunId(run.runId);
        setLog("");
      }),
    stop: (runId: string) => operate((api, agentId) => api.stopWorkspaceRun({ agentId, runId })),
  };
}
