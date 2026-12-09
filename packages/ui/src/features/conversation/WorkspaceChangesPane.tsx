import type { WorkspaceChangeStatus, WorkspaceTurnChanges } from "@mesthibot/contracts/ipc";
import type { AppTextKey } from "@mesthibot/i18n";
import { Button, Input, RotateCcw, SwitchField } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import "./workspace-changes.css";

export interface WorkspaceChangesPaneProps {
  changes: WorkspaceTurnChanges | null | undefined;
  error: string | null;
  selectedPath: string | null;
  diff: string | null;
  busy: boolean;
  resizer?: JSX.Element;
  onSelect: (path: string) => void;
  onRefresh: () => void;
  onUndo: () => void;
  onCommit: (message: string) => void;
  autoOpen?: boolean | undefined;
  onAutoOpenChange?: ((enabled: boolean) => void) | undefined;
}

const STATUS_LABELS = {
  added: "conversation.workspaceChanges.added",
  modified: "conversation.workspaceChanges.modified",
  deleted: "conversation.workspaceChanges.deleted",
} as const satisfies Record<WorkspaceChangeStatus, AppTextKey>;

type DiffLineKind = "meta" | "hunk" | "add" | "remove" | "context";

function diffLineKind(line: string): DiffLineKind {
  if (line.startsWith("+++") || line.startsWith("---") || line.startsWith("diff ") || line.startsWith("index "))
    return "meta";
  if (line.startsWith("@@")) return "hunk";
  if (line.startsWith("+")) return "add";
  if (line.startsWith("-")) return "remove";
  return "context";
}

export function WorkspaceChangesPane(props: WorkspaceChangesPaneProps) {
  const { t } = useText();
  const [confirmUndo, setConfirmUndo] = createSignal(false);
  const [commitOpen, setCommitOpen] = createSignal(false);
  const [message, setMessage] = createSignal("");
  const files = () => props.changes?.files ?? [];

  return (
    <aside
      id="workspace-changes-panel"
      class="browser-panel workspace-changes-pane"
      aria-label={t("conversation.sidePanel.pane.changes")}
    >
      {props.resizer}
      <div class="workspace-changes-scroll">
        <div class="workspace-changes-toolbar">
          <p class="workspace-changes-title">{t("conversation.workspaceChanges.title")}</p>
          <Button variant="ghost" size="sm" disabled={props.busy} onClick={() => props.onRefresh()}>
            {t("conversation.workspaceChanges.refresh")}
          </Button>
        </div>
        <Show when={props.error}>{(error) => <p class="workspace-changes-error">{error()}</p>}</Show>
        <Show
          when={props.changes !== undefined}
          fallback={<p class="workspace-changes-empty">{t("conversation.workspaceChanges.loading")}</p>}
        >
          <Show
            when={files().length > 0}
            fallback={<p class="workspace-changes-empty">{t("conversation.workspaceChanges.empty")}</p>}
          >
            <ul class="workspace-changes-list" aria-label={t("conversation.workspaceChanges.files")}>
              <For each={files()}>
                {(file) => (
                  <li>
                    <Button
                      variant="ghost"
                      class="workspace-changes-row"
                      aria-current={props.selectedPath === file.path ? "true" : undefined}
                      onClick={() => props.onSelect(file.path)}
                    >
                      <span class="workspace-changes-status" data-status={file.status}>
                        {t(STATUS_LABELS[file.status])}
                      </span>
                      <span class="workspace-changes-path">{file.path}</span>
                    </Button>
                  </li>
                )}
              </For>
            </ul>
            <Show when={props.changes?.truncated}>
              <p class="workspace-changes-empty">{t("conversation.workspaceChanges.truncated")}</p>
            </Show>
            <div class="workspace-changes-actions">
              <Show
                when={confirmUndo()}
                fallback={
                  <Button variant="secondary" size="sm" disabled={props.busy} onClick={() => setConfirmUndo(true)}>
                    <RotateCcw aria-hidden="true" />
                    {t("conversation.workspaceChanges.undo")}
                  </Button>
                }
              >
                <p class="workspace-changes-confirm">{t("conversation.workspaceChanges.undoConfirm")}</p>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={props.busy}
                  onClick={() => {
                    setConfirmUndo(false);
                    props.onUndo();
                  }}
                >
                  {t("conversation.workspaceChanges.undoYes")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmUndo(false)}>
                  {t("conversation.workspaceChanges.cancel")}
                </Button>
              </Show>
              <Show when={props.changes?.committable}>
                <Show
                  when={commitOpen()}
                  fallback={
                    <Button variant="secondary" size="sm" disabled={props.busy} onClick={() => setCommitOpen(true)}>
                      {t("conversation.workspaceChanges.commit")}
                    </Button>
                  }
                >
                  <Input
                    value={message()}
                    maxlength={500}
                    aria-label={t("conversation.workspaceChanges.commitMessage")}
                    placeholder={t("conversation.workspaceChanges.commitMessage")}
                    onInput={(event) => setMessage(event.currentTarget.value)}
                  />
                  <Button
                    size="sm"
                    disabled={props.busy || message().trim().length === 0}
                    onClick={() => {
                      setCommitOpen(false);
                      props.onCommit(message().trim());
                      setMessage("");
                    }}
                  >
                    {t("conversation.workspaceChanges.commitYes")}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setCommitOpen(false)}>
                    {t("conversation.workspaceChanges.cancel")}
                  </Button>
                </Show>
              </Show>
            </div>
          </Show>
        </Show>
        <Show when={props.onAutoOpenChange}>
          {(change) => (
            <SwitchField
              class="workspace-changes-auto-open"
              checked={props.autoOpen ?? true}
              onChange={(on: boolean) => change()(on)}
              label={t("conversation.workspaceChanges.autoOpen")}
            />
          )}
        </Show>
        <Show when={props.selectedPath && props.diff !== null}>
          <pre class="workspace-changes-diff">
            <For each={(props.diff ?? "").split("\n")}>
              {(line) => (
                <span class="workspace-changes-diff-line" data-kind={diffLineKind(line)}>
                  {line}
                </span>
              )}
            </For>
          </pre>
        </Show>
      </div>
    </aside>
  );
}
