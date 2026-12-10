import type { WorkspaceChangeStatus, WorkspaceTurnChanges, WorkspaceTurnSummary } from "@mesthibot/contracts/ipc";
import type { AppTextKey } from "@mesthibot/i18n";
import { Button, Input, RotateCcw, SwitchField } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import { createSignal, For, Show } from "solid-js";
import "./workspace-changes.css";

export interface WorkspaceChangesPaneProps {
  changes: WorkspaceTurnChanges | null | undefined;
  error: string | null;
  selectedPath: string | null;
  diff: string | null;
  busy: boolean;
  onSelect: (path: string) => void;
  onRefresh: () => void;
  onUndo: () => void;
  onCommit: (message: string) => void;
  autoOpen?: boolean | undefined;
  onAutoOpenChange?: ((enabled: boolean) => void) | undefined;
  turns?: readonly WorkspaceTurnSummary[] | undefined;
  agentName?: string | undefined;
  onSelectTurn?: ((turnId: string) => void) | undefined;
}

function turnTime(startedAt: string): string {
  return new Date(startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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
  const latestTurnId = () => props.turns?.[0]?.turnId ?? props.changes?.turnId;
  const isLatest = () => props.changes?.turnId === latestTurnId();
  const counted = () => files().some((file) => file.added !== undefined);
  const totals = () =>
    files().reduce(
      (sum, file) => ({ added: sum.added + (file.added ?? 0), removed: sum.removed + (file.removed ?? 0) }),
      { added: 0, removed: 0 },
    );
  const otherTurns = () => (props.turns ?? []).filter((turn) => turn.turnId !== props.changes?.turnId);
  const title = () => {
    const changes = props.changes;
    if (!changes || !props.turns) return t("conversation.workspaceChanges.title");
    const time = turnTime(changes.startedAt);
    return props.agentName
      ? t("conversation.workspaceChanges.turnTitle", { name: props.agentName, time })
      : t("conversation.workspaceChanges.turnTitleNoName", { time });
  };

  return (
    <div class="workspace-changes-scroll">
      <div class="workspace-changes-toolbar">
        <p class="workspace-changes-title">{title()}</p>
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
          <Show when={counted()}>
            <p class="workspace-changes-empty">
              {t("conversation.workspaceChanges.summary", { count: files().length })}{" "}
              <span class="workspace-changes-added">+{totals().added}</span>{" "}
              <span class="workspace-changes-removed">−{totals().removed}</span>
            </p>
          </Show>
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
                    <Show when={file.added !== undefined}>
                      <span class="workspace-changes-counts">
                        <Show when={(file.added ?? 0) > 0}>
                          <span class="workspace-changes-added">+{file.added}</span>
                        </Show>
                        <Show when={(file.removed ?? 0) > 0}>
                          <span class="workspace-changes-removed">−{file.removed}</span>
                        </Show>
                      </span>
                    </Show>
                  </Button>
                </li>
              )}
            </For>
          </ul>
          <Show when={props.changes?.truncated}>
            <p class="workspace-changes-empty">{t("conversation.workspaceChanges.truncated")}</p>
          </Show>
          <div class="workspace-changes-actions">
            <Show when={isLatest()}>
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
      <Show when={props.onSelectTurn && otherTurns().length > 0}>
        <div class="workspace-changes-actions">
          <span class="workspace-changes-empty">
            {isLatest() ? t("conversation.workspaceChanges.earlier") : t("conversation.workspaceChanges.otherTurns")}
          </span>
          <For each={otherTurns()}>
            {(turn) => (
              <Button variant="ghost" size="xs" onClick={() => props.onSelectTurn?.(turn.turnId)}>
                {turn.turnId === latestTurnId() ? t("conversation.workspaceChanges.latest") : turnTime(turn.startedAt)}
              </Button>
            )}
          </For>
        </div>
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
  );
}
