import type { WorkspaceChangeStatus, WorkspaceTurnChanges } from "@mesthibot/contracts/ipc";
import type { AppTextKey } from "@mesthibot/i18n";
import { Button, FileDiff, FolderCode, Globe2, IconButton, X } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import { For, Show } from "solid-js";
import "./workspace-turn-card.css";

const SHOWN_FILES = 3;

const STATUS_TAGS = {
  added: "conversation.workspaceTurnCard.added",
  modified: "conversation.workspaceTurnCard.modified",
  deleted: "conversation.workspaceTurnCard.deleted",
} as const satisfies Record<WorkspaceChangeStatus, AppTextKey>;

export interface WorkspaceTurnCardProps {
  changes: WorkspaceTurnChanges;
  onViewChanges: () => void;
  onPreview?: (() => void) | undefined;
  onDismiss: () => void;
}

export function WorkspaceTurnCard(props: WorkspaceTurnCardProps) {
  const { t } = useText();
  const files = () => props.changes.files;
  const counted = () => files().some((file) => file.added !== undefined);
  const added = () => files().reduce((sum, file) => sum + (file.added ?? 0), 0);
  const removed = () => files().reduce((sum, file) => sum + (file.removed ?? 0), 0);
  const hidden = () => Math.max(0, files().length - SHOWN_FILES);

  return (
    <section class="workspace-turn-card" aria-label={t("conversation.workspaceTurnCard.label")}>
      <div class="workspace-turn-card-head">
        <FolderCode aria-hidden="true" />
        <span class="workspace-turn-card-title">
          {t("conversation.workspaceTurnCard.title", { count: files().length })}
        </span>
        <Show when={counted()}>
          <span class="workspace-turn-card-added">+{added()}</span>
          <span class="workspace-turn-card-removed">−{removed()}</span>
        </Show>
        <span class="workspace-turn-card-spacer" />
        <IconButton
          variant="ghost"
          size="icon-xs"
          label={t("conversation.workspaceTurnCard.dismiss")}
          onClick={() => props.onDismiss()}
        >
          <X aria-hidden="true" />
        </IconButton>
      </div>
      <ul class="workspace-turn-card-files">
        <For each={files().slice(0, SHOWN_FILES)}>
          {(file) => (
            <li class="workspace-turn-card-file">
              <span class="workspace-turn-card-tag" data-status={file.status}>
                {t(STATUS_TAGS[file.status])}
              </span>
              <span class="workspace-turn-card-path">{file.path}</span>
              <Show when={(file.added ?? 0) > 0}>
                <span class="workspace-turn-card-added">+{file.added}</span>
              </Show>
              <Show when={(file.removed ?? 0) > 0}>
                <span class="workspace-turn-card-removed">−{file.removed}</span>
              </Show>
            </li>
          )}
        </For>
        <Show when={hidden() > 0}>
          <li class="workspace-turn-card-more">{t("conversation.workspaceTurnCard.more", { count: hidden() })}</li>
        </Show>
      </ul>
      <div class="workspace-turn-card-actions">
        <Button variant="secondary" size="sm" onClick={() => props.onViewChanges()}>
          <FileDiff aria-hidden="true" />
          {t("conversation.workspaceTurnCard.viewChanges")}
        </Button>
        <Show when={props.onPreview}>
          {(preview) => (
            <Button variant="ghost" size="sm" onClick={() => preview()()}>
              <Globe2 aria-hidden="true" />
              {t("conversation.workspaceTurnCard.preview")}
            </Button>
          )}
        </Show>
      </div>
    </section>
  );
}
