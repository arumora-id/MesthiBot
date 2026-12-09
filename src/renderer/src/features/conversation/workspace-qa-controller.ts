import type {
  QaItemDraft,
  QaItemRef,
  QaStatus,
  SaveQaItemInput,
  SetQaStatusInput,
  WorkspaceQaState,
} from "@mesthibot/contracts/ipc";
import { createEffect, createSignal, untrack } from "solid-js";

export interface WorkspaceQaApi {
  workspaceQaState(agentId: string): Promise<WorkspaceQaState>;
  saveQaItem(input: SaveQaItemInput): Promise<WorkspaceQaState>;
  setQaStatus(input: SetQaStatusInput): Promise<WorkspaceQaState>;
  removeQaItem(input: QaItemRef): Promise<WorkspaceQaState>;
}

export function createWorkspaceQaController(options: {
  api: () => WorkspaceQaApi | null;
  agentId: () => string | null;
  shown: () => boolean;
}) {
  const [state, setState] = createSignal<WorkspaceQaState | undefined>(undefined);
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const failure = (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause));

  function run(operation: (api: WorkspaceQaApi, agentId: string) => Promise<WorkspaceQaState>): void {
    const api = options.api();
    const agentId = untrack(options.agentId);
    if (!api || !agentId) return;
    setBusy(true);
    setError(null);
    void operation(api, agentId)
      .then((next) => {
        if (untrack(options.agentId) === agentId) setState(next);
      }, failure)
      .finally(() => setBusy(false));
  }

  const refresh = () => run((api, agentId) => api.workspaceQaState(agentId));

  createEffect(
    () => (options.shown() ? options.agentId() : null),
    (agentId) => {
      if (!agentId) return;
      setState(undefined);
      refresh();
    },
  );

  return {
    state,
    error,
    busy,
    refresh,
    save: (item: QaItemDraft) => run((api, agentId) => api.saveQaItem({ agentId, item })),
    status: (itemId: string, status: QaStatus, note: string) =>
      run((api, agentId) => api.setQaStatus({ agentId, itemId, status, note })),
    remove: (itemId: string) => run((api, agentId) => api.removeQaItem({ agentId, itemId })),
  };
}
