import type { PublishRecord, PublishStatus, PublishTarget, WorkspacePublishState } from "@mesthibot/contracts/ipc";
import type { AppTextKey } from "@mesthibot/i18n";
import { Button, Field, Input, NativeSelect } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import { createSignal, For, Show } from "solid-js";

export interface WorkspacePublishSectionProps {
  state: WorkspacePublishState | undefined;
  busy: boolean;
  canManage: boolean;
  onSaveTarget: (target: PublishTarget | null) => void;
  onPublish: () => void;
  blocked?: boolean | undefined;
}

const STATUS_LABELS = {
  running: "conversation.workspacePublish.running",
  succeeded: "conversation.workspacePublish.succeeded",
  failed: "conversation.workspacePublish.failed",
} as const satisfies Record<PublishStatus, AppTextKey>;

function publishTime(record: PublishRecord): string {
  return new Date(record.startedAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
}

export function WorkspacePublishSection(props: WorkspacePublishSectionProps) {
  const { t } = useText();
  const [editing, setEditing] = createSignal(false);
  const [confirming, setConfirming] = createSignal(false);
  const [accountId, setAccountId] = createSignal("");
  const [project, setProject] = createSignal("");
  const [branch, setBranch] = createSignal("main");
  const [directory, setDirectory] = createSignal("dist");
  const [keyId, setKeyId] = createSignal("");
  const target = () => props.state?.target ?? null;
  const keys = () => props.state?.keys ?? [];
  const running = () => props.state?.history.some((record) => record.status === "running") ?? false;

  const startEditing = () => {
    const current = target();
    setAccountId(current?.accountId ?? "");
    setProject(current?.project ?? "");
    setBranch(current?.branch ?? "main");
    setDirectory(current?.directory ?? "dist");
    setKeyId(current?.keyId ?? keys()[0]?.id ?? "");
    setEditing(true);
  };
  const ready = () =>
    /^[0-9a-f]{32}$/u.test(accountId().trim()) &&
    /^[a-z0-9][a-z0-9-]{0,57}$/u.test(project().trim()) &&
    branch().trim().length > 0 &&
    directory().trim().length > 0 &&
    keyId().length > 0;

  return (
    <section class="workspace-publish" aria-label={t("conversation.workspacePublish.title")}>
      <p class="workspace-runs-heading">{t("conversation.workspacePublish.title")}</p>
      <Show
        when={!editing()}
        fallback={
          <div class="workspace-publish-form">
            <Field label={t("conversation.workspacePublish.accountId")}>
              <Input value={accountId()} maxlength={32} onInput={(event) => setAccountId(event.currentTarget.value)} />
            </Field>
            <Field label={t("conversation.workspacePublish.project")}>
              <Input value={project()} maxlength={58} onInput={(event) => setProject(event.currentTarget.value)} />
            </Field>
            <Field label={t("conversation.workspacePublish.branch")}>
              <Input value={branch()} maxlength={100} onInput={(event) => setBranch(event.currentTarget.value)} />
            </Field>
            <Field label={t("conversation.workspacePublish.directory")}>
              <Input value={directory()} maxlength={300} onInput={(event) => setDirectory(event.currentTarget.value)} />
            </Field>
            <Field label={t("conversation.workspacePublish.key")}>
              <NativeSelect value={keyId()} onChange={(event) => setKeyId(event.currentTarget.value)}>
                <For each={keys()}>{(key) => <option value={key.id}>{key.name}</option>}</For>
              </NativeSelect>
            </Field>
            <Show when={keys().length === 0}>
              <p class="workspace-changes-empty">{t("conversation.workspacePublish.noKeys")}</p>
            </Show>
            <div class="workspace-changes-actions">
              <Button
                size="sm"
                disabled={props.busy || !ready()}
                onClick={() => {
                  props.onSaveTarget({
                    kind: "cloudflare-pages",
                    accountId: accountId().trim(),
                    project: project().trim(),
                    branch: branch().trim(),
                    directory: directory().trim().replace(/^\.\//u, ""),
                    keyId: keyId(),
                  });
                  setEditing(false);
                }}
              >
                {t("conversation.workspacePublish.save")}
              </Button>
              <Show when={target()}>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={props.busy}
                  onClick={() => {
                    props.onSaveTarget(null);
                    setEditing(false);
                  }}
                >
                  {t("conversation.workspacePublish.remove")}
                </Button>
              </Show>
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                {t("conversation.workspaceChanges.cancel")}
              </Button>
            </div>
          </div>
        }
      >
        <Show
          when={target()}
          fallback={
            <div class="workspace-changes-actions">
              <p class="workspace-changes-empty">{t("conversation.workspacePublish.none")}</p>
              <Show when={props.canManage}>
                <Button variant="secondary" size="sm" onClick={startEditing}>
                  {t("conversation.workspacePublish.setUp")}
                </Button>
              </Show>
            </div>
          }
        >
          {(current) => (
            <>
              <Show when={props.blocked}>
                <p class="workspace-changes-empty">{t("conversation.workspacePublish.blocked")}</p>
              </Show>
              <p class="workspace-publish-summary">
                {t("conversation.workspacePublish.summary", {
                  project: current().project,
                  directory: current().directory,
                  branch: current().branch,
                })}
              </p>
              <Show when={props.canManage}>
                <div class="workspace-changes-actions">
                  <Show
                    when={confirming()}
                    fallback={
                      <>
                        <Button
                          size="sm"
                          disabled={props.busy || running() || props.blocked === true}
                          onClick={() => setConfirming(true)}
                        >
                          {t("conversation.workspacePublish.publish")}
                        </Button>
                        <Button variant="ghost" size="sm" disabled={props.busy} onClick={startEditing}>
                          {t("conversation.workspacePublish.edit")}
                        </Button>
                      </>
                    }
                  >
                    <p class="workspace-changes-confirm">
                      {t("conversation.workspacePublish.confirm", {
                        directory: current().directory,
                        project: current().project,
                      })}
                    </p>
                    <Button
                      size="sm"
                      disabled={props.busy}
                      onClick={() => {
                        setConfirming(false);
                        props.onPublish();
                      }}
                    >
                      {t("conversation.workspacePublish.publishYes")}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                      {t("conversation.workspaceChanges.cancel")}
                    </Button>
                  </Show>
                </div>
              </Show>
            </>
          )}
        </Show>
      </Show>
      <Show when={(props.state?.history.length ?? 0) > 0}>
        <ul class="workspace-changes-list" aria-label={t("conversation.workspacePublish.history")}>
          <For each={props.state?.history ?? []}>
            {(record) => (
              <li class="workspace-publish-record">
                <span class="workspace-runs-status" data-status={record.status}>
                  {t(STATUS_LABELS[record.status])}
                </span>
                <Show
                  when={record.url}
                  fallback={<span class="workspace-publish-error">{record.error ?? record.project}</span>}
                >
                  {(url) => (
                    <a class="workspace-publish-link" href={url()} target="_blank" rel="noreferrer">
                      {url()}
                    </a>
                  )}
                </Show>
                <span class="workspace-runs-time">{publishTime(record)}</span>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </section>
  );
}
