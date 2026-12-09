import type { QaItem, QaItemDraft, QaStatus, WorkspaceQaState } from "@mesthibot/contracts/ipc";
import type { AppTextKey } from "@mesthibot/i18n";
import { Button, Field, Input, NativeSelect, Textarea } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import "./workspace-changes.css";
import "./workspace-runs.css";
import "./workspace-qa.css";

export interface WorkspaceQaPaneProps {
  state: WorkspaceQaState | undefined;
  error: string | null;
  busy: boolean;
  canWaive: boolean;
  resizer?: JSX.Element;
  onSave: (item: QaItemDraft) => void;
  onStatus: (itemId: string, status: QaStatus, note: string) => void;
  onRemove?: ((itemId: string) => void) | undefined;
  onSendToAgent: (item: QaItem) => void;
  onRefresh: () => void;
}

const STATUS_LABELS = {
  untested: "conversation.workspaceQa.untested",
  passed: "conversation.workspaceQa.passed",
  failed: "conversation.workspaceQa.failed",
  waived: "conversation.workspaceQa.waived",
} as const satisfies Record<QaStatus, AppTextKey>;

function QaRow(props: {
  item: QaItem;
  busy: boolean;
  canWaive: boolean;
  onEdit: () => void;
  onStatus: WorkspaceQaPaneProps["onStatus"];
  onRemove: WorkspaceQaPaneProps["onRemove"];
  onSendToAgent: WorkspaceQaPaneProps["onSendToAgent"];
}) {
  const { t } = useText();
  const [open, setOpen] = createSignal(false);
  const [note, setNote] = createSignal(props.item.note);
  const statuses = (): QaStatus[] =>
    props.canWaive ? ["untested", "passed", "failed", "waived"] : ["untested", "passed", "failed"];
  return (
    <li class="workspace-qa-item" data-status={props.item.status}>
      <Button
        variant="ghost"
        class="workspace-changes-row"
        aria-expanded={open() ? "true" : "false"}
        onClick={() => {
          setOpen(!open());
        }}
      >
        <span
          class="workspace-runs-status"
          data-status={props.item.status === "passed" ? "succeeded" : props.item.status}
        >
          {t(STATUS_LABELS[props.item.status])}
        </span>
        <span class="workspace-changes-path">{props.item.title}</span>
      </Button>
      <Show when={open()}>
        <div class="workspace-qa-detail">
          <Show when={props.item.steps}>
            <p class="workspace-qa-label">{t("conversation.workspaceQa.steps")}</p>
            <p class="workspace-qa-text">{props.item.steps}</p>
          </Show>
          <Show when={props.item.expected}>
            <p class="workspace-qa-label">{t("conversation.workspaceQa.expected")}</p>
            <p class="workspace-qa-text">{props.item.expected}</p>
          </Show>
          <Show when={props.item.tester}>
            {(tester) => (
              <p class="workspace-changes-empty">{t("conversation.workspaceQa.testedBy", { name: tester() })}</p>
            )}
          </Show>
          <Field label={t("conversation.workspaceQa.note")}>
            <Textarea
              value={note()}
              rows={2}
              maxlength={4_000}
              onInput={(event) => setNote(event.currentTarget.value)}
            />
          </Field>
          <div class="workspace-changes-actions">
            <NativeSelect
              size="sm"
              value={props.item.status}
              disabled={props.busy}
              aria-label={t("conversation.workspaceQa.status")}
              onChange={(event) => {
                const next = statuses().find((status) => status === event.currentTarget.value);
                if (next) props.onStatus(props.item.id, next, note());
              }}
            >
              <For each={statuses()}>{(status) => <option value={status}>{t(STATUS_LABELS[status])}</option>}</For>
            </NativeSelect>
            <Button
              variant="ghost"
              size="sm"
              disabled={props.busy}
              onClick={() => props.onStatus(props.item.id, props.item.status, note())}
            >
              {t("conversation.workspaceQa.saveNote")}
            </Button>
            <Show when={props.item.status === "failed"}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => props.onSendToAgent({ ...props.item, note: note() })}
              >
                {t("conversation.workspaceQa.sendToAgent")}
              </Button>
            </Show>
            <Button variant="ghost" size="sm" onClick={() => props.onEdit()}>
              {t("conversation.workspaceQa.edit")}
            </Button>
            <Show when={props.onRemove}>
              {(remove) => (
                <Button variant="ghost" size="sm" disabled={props.busy} onClick={() => remove()(props.item.id)}>
                  {t("conversation.workspaceQa.remove")}
                </Button>
              )}
            </Show>
          </div>
        </div>
      </Show>
    </li>
  );
}

export function WorkspaceQaPane(props: WorkspaceQaPaneProps) {
  const { t } = useText();
  const [draft, setDraft] = createSignal<QaItemDraft | null>(null);
  const gate = () => props.state?.gate;
  const patch = (change: Partial<QaItemDraft>) =>
    setDraft((current) => (current ? { ...current, ...change } : current));

  return (
    <aside
      id="workspace-qa-panel"
      class="browser-panel workspace-changes-pane"
      aria-label={t("conversation.sidePanel.pane.qa")}
    >
      {props.resizer}
      <div class="workspace-changes-scroll">
        <div class="workspace-changes-toolbar">
          <p class="workspace-changes-title">{t("conversation.workspaceQa.title")}</p>
          <div class="workspace-changes-actions">
            <Button variant="ghost" size="sm" disabled={props.busy} onClick={() => props.onRefresh()}>
              {t("conversation.workspaceRuns.refresh")}
            </Button>
            <Show when={!draft()}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setDraft({ id: crypto.randomUUID(), title: "", steps: "", expected: "" })}
              >
                {t("conversation.workspaceQa.add")}
              </Button>
            </Show>
          </div>
        </div>
        <Show when={props.error}>{(error) => <p class="workspace-changes-error">{error()}</p>}</Show>
        <Show when={gate()}>
          {(current) => (
            <div class="workspace-qa-gate" data-ready={current().ready ? "" : undefined}>
              <p class="workspace-qa-gate-title">
                {current().total === 0
                  ? t("conversation.workspaceQa.gateEmpty")
                  : current().ready
                    ? t("conversation.workspaceQa.gateReady")
                    : t("conversation.workspaceQa.gateBlocked")}
              </p>
              <Show when={current().total > 0}>
                <p class="workspace-changes-empty">
                  {t("conversation.workspaceQa.counts", {
                    passed: String(current().passed),
                    failed: String(current().failed),
                    untested: String(current().untested),
                    waived: String(current().waived),
                  })}
                </p>
              </Show>
            </div>
          )}
        </Show>
        <Show when={draft()}>
          {(current) => (
            <div class="workspace-publish-form">
              <Field label={t("conversation.workspaceQa.itemTitle")}>
                <Input
                  value={current().title}
                  maxlength={200}
                  onInput={(event) => patch({ title: event.currentTarget.value })}
                />
              </Field>
              <Field label={t("conversation.workspaceQa.steps")}>
                <Textarea
                  value={current().steps}
                  rows={4}
                  maxlength={4_000}
                  onInput={(event) => patch({ steps: event.currentTarget.value })}
                />
              </Field>
              <Field label={t("conversation.workspaceQa.expected")}>
                <Textarea
                  value={current().expected}
                  rows={2}
                  maxlength={4_000}
                  onInput={(event) => patch({ expected: event.currentTarget.value })}
                />
              </Field>
              <div class="workspace-changes-actions">
                <Button
                  size="sm"
                  disabled={props.busy || current().title.trim().length === 0}
                  onClick={() => {
                    props.onSave({ ...current(), title: current().title.trim() });
                    setDraft(null);
                  }}
                >
                  {t("conversation.workspaceQa.save")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
                  {t("conversation.workspaceChanges.cancel")}
                </Button>
              </div>
            </div>
          )}
        </Show>
        <Show
          when={props.state !== undefined}
          fallback={<p class="workspace-changes-empty">{t("conversation.workspaceQa.loading")}</p>}
        >
          <Show
            when={(props.state?.items.length ?? 0) > 0}
            fallback={<p class="workspace-changes-empty">{t("conversation.workspaceQa.none")}</p>}
          >
            <ul class="workspace-changes-list" aria-label={t("conversation.workspaceQa.items")}>
              <For each={props.state?.items ?? []}>
                {(item) => (
                  <QaRow
                    item={item}
                    busy={props.busy}
                    canWaive={props.canWaive}
                    onEdit={() =>
                      setDraft({ id: item.id, title: item.title, steps: item.steps, expected: item.expected })
                    }
                    onStatus={props.onStatus}
                    onRemove={props.onRemove}
                    onSendToAgent={props.onSendToAgent}
                  />
                )}
              </For>
            </ul>
          </Show>
        </Show>
      </div>
    </aside>
  );
}
