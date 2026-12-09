import type {
  PublishRecord,
  PublishTarget,
  SetPublishTargetInput,
  WorkspacePublishState,
} from "@mesthibot/contracts/ipc";
import { createEffect, createSignal, untrack } from "solid-js";

export interface WorkspacePublishApi {
  workspacePublishState(agentId: string): Promise<WorkspacePublishState>;
  setPublishTarget(input: SetPublishTargetInput): Promise<WorkspacePublishState>;
  publishWorkspace(agentId: string): Promise<PublishRecord>;
}

interface WorkspacePublishControllerOptions {
  api: () => WorkspacePublishApi | null;
  agentId: () => string | null;
  shown: () => boolean;
  failed: (error: unknown) => void;
}

const POLL_MS = 2_000;

export function createWorkspacePublishController(options: WorkspacePublishControllerOptions) {
  const [state, setState] = createSignal<WorkspacePublishState | undefined>(undefined);
  const [busy, setBusy] = createSignal(false);

  function refresh(): void {
    const api = options.api();
    const agentId = untrack(options.agentId);
    if (!api || !agentId) return;
    void api.workspacePublishState(agentId).then((next) => {
      if (untrack(options.agentId) === agentId) setState(next);
    }, options.failed);
  }

  createEffect(
    () => (options.shown() ? options.agentId() : null),
    (agentId) => {
      if (!agentId) return;
      setState(undefined);
      refresh();
    },
  );

  createEffect(
    () => options.shown() && (state()?.history.some((record) => record.status === "running") ?? false),
    (polling) => {
      if (!polling) return;
      const timer = window.setInterval(refresh, POLL_MS);
      return () => window.clearInterval(timer);
    },
  );

  function operate(operation: (api: WorkspacePublishApi, agentId: string) => Promise<unknown>): void {
    const api = options.api();
    const agentId = untrack(options.agentId);
    if (!api || !agentId) return;
    setBusy(true);
    void operation(api, agentId)
      .then(() => refresh(), options.failed)
      .finally(() => setBusy(false));
  }

  return {
    state,
    busy,
    saveTarget: (target: PublishTarget | null) =>
      operate(async (api, agentId) => setState(await api.setPublishTarget({ agentId, target }))),
    publish: () => operate((api, agentId) => api.publishWorkspace(agentId)),
  };
}
