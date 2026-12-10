import type { WorkspaceDirectory, WorkspaceDirectoryEntry } from "@mesthibot/contracts/ipc";
import { ArrowUp, Button, File, Folder } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import { For, Show } from "solid-js";
import "./workspace-changes.css";

export interface WorkspaceFilesTabProps {
  directory: WorkspaceDirectory | undefined;
  error: string | null;
  onOpen: (entry: WorkspaceDirectoryEntry) => void;
  onUp: (path: string) => void;
  onRefresh: () => void;
}

export function WorkspaceFilesTab(props: WorkspaceFilesTabProps) {
  const { t } = useText();
  return (
    <div class="workspace-changes-scroll">
      <div class="workspace-changes-toolbar">
        <code class="workspace-panel-path">{props.directory?.path === "." ? "/" : (props.directory?.path ?? "")}</code>
        <div class="workspace-changes-actions">
          <Show when={props.directory?.parentPath}>
            {(parent) => (
              <Button variant="ghost" size="sm" onClick={() => props.onUp(parent())}>
                <ArrowUp aria-hidden="true" />
                {t("conversation.workspace.up")}
              </Button>
            )}
          </Show>
          <Button variant="ghost" size="sm" onClick={() => props.onRefresh()}>
            {t("conversation.workspaceRuns.refresh")}
          </Button>
        </div>
      </div>
      <Show when={props.error}>{(error) => <p class="workspace-changes-error">{error()}</p>}</Show>
      <Show
        when={props.directory}
        fallback={<p class="workspace-changes-empty">{t("conversation.workspace.loadingFiles")}</p>}
      >
        {(directory) => (
          <Show
            when={directory().entries.length > 0}
            fallback={<p class="workspace-changes-empty">{t("conversation.workspace.emptyFolder")}</p>}
          >
            <ul class="workspace-changes-list" aria-label={t("conversation.workspace.tab.files")}>
              <For each={directory().entries}>
                {(entry) => (
                  <li>
                    <Button variant="ghost" class="workspace-changes-row" onClick={() => props.onOpen(entry)}>
                      <Show when={entry.kind === "directory"} fallback={<File aria-hidden="true" />}>
                        <Folder aria-hidden="true" />
                      </Show>
                      <span class="workspace-changes-path">{entry.name}</span>
                    </Button>
                  </li>
                )}
              </For>
            </ul>
            <Show when={directory().truncated}>
              <p class="workspace-changes-empty">{t("conversation.workspace.truncated")}</p>
            </Show>
          </Show>
        )}
      </Show>
    </div>
  );
}
