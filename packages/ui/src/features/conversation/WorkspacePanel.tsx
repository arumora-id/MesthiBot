import type { AppTextKey } from "@mesthibot/i18n";
import { Badge, Button, Code, FolderCode, FolderOpen, Tabs } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import "./workspace-panel.css";

export const WORKSPACE_TABS = ["files", "changes", "run", "preview", "qa", "database"] as const;
export type WorkspaceTab = (typeof WORKSPACE_TABS)[number];

const TAB_LABELS = {
  files: "conversation.workspace.tab.files",
  changes: "conversation.sidePanel.pane.changes",
  run: "conversation.sidePanel.pane.run",
  preview: "conversation.workspace.tab.preview",
  qa: "conversation.sidePanel.pane.qa",
  database: "conversation.sidePanel.pane.database",
} as const satisfies Record<WorkspaceTab, AppTextKey>;

export interface WorkspacePanelTabInfo {
  id: WorkspaceTab;
  count?: number | undefined;
  tone?: "neutral" | "danger" | undefined;
  live?: boolean | undefined;
}

export interface WorkspacePanelProps {
  tabs: readonly WorkspacePanelTabInfo[];
  tab: WorkspaceTab;
  folderName: string | null;
  path: string | null;
  changeCount?: number | undefined;
  resizer?: JSX.Element;
  onTab: (tab: WorkspaceTab) => void;
  onOpenFolder?: (() => void) | undefined;
  onOpenEditor?: (() => void) | undefined;
  children: JSX.Element;
}

export function isWorkspaceTab(value: string): value is WorkspaceTab {
  return WORKSPACE_TABS.some((tab) => tab === value);
}

export function WorkspacePanel(props: WorkspacePanelProps) {
  const { t } = useText();
  const shownTab = () =>
    props.tabs.some((tab) => tab.id === props.tab) ? props.tab : (props.tabs[0]?.id ?? props.tab);

  return (
    <aside
      id="workspace-panel"
      class="browser-panel workspace-panel"
      aria-label={t("conversation.sidePanel.pane.workspace")}
    >
      {props.resizer}
      <header class="workspace-panel-header">
        <span class="workspace-panel-folder">
          <FolderCode aria-hidden="true" />
          <span class="workspace-panel-folder-name">
            {props.folderName ?? t("conversation.workspace.folderFallback")}
          </span>
        </span>
        <Show when={props.path}>{(path) => <code class="workspace-panel-path">{path()}</code>}</Show>
        <span class="workspace-panel-spacer" />
        <Show when={(props.changeCount ?? 0) > 0}>
          <span class="workspace-panel-changes">
            <span class="workspace-panel-dot" aria-hidden="true" />
            {t("conversation.workspace.changeCount", { count: props.changeCount ?? 0 })}
          </span>
        </Show>
        <Show when={props.onOpenFolder}>
          {(open) => (
            <Button variant="secondary" size="xs" onClick={() => open()()}>
              <FolderOpen aria-hidden="true" />
              {t("conversation.workspace.openFolder")}
            </Button>
          )}
        </Show>
        <Show when={props.onOpenEditor}>
          {(open) => (
            <Button variant="secondary" size="xs" onClick={() => open()()}>
              <Code aria-hidden="true" />
              {t("conversation.workspace.openEditor")}
            </Button>
          )}
        </Show>
      </header>
      <Tabs.Root
        class="workspace-panel-tabs"
        value={shownTab()}
        onChange={(value) => {
          if (isWorkspaceTab(value)) props.onTab(value);
        }}
      >
        <Tabs.List class="workspace-panel-tab-list" aria-label={t("conversation.sidePanel.pane.workspace")}>
          <For each={props.tabs}>
            {(tab) => (
              <Tabs.Trigger class="workspace-panel-tab" value={tab.id}>
                {t(TAB_LABELS[tab.id])}
                <Show when={(tab.count ?? 0) > 0}>
                  <Badge
                    variant={tab.tone === "danger" ? "destructive" : "secondary"}
                    class="workspace-panel-tab-count"
                  >
                    {tab.count}
                  </Badge>
                </Show>
                <Show when={tab.live}>
                  <span class="workspace-panel-live" role="img" aria-label={t("conversation.workspace.running")} />
                </Show>
              </Tabs.Trigger>
            )}
          </For>
        </Tabs.List>
        <Tabs.Content class="workspace-panel-body" value={shownTab()}>
          {props.children}
        </Tabs.Content>
      </Tabs.Root>
    </aside>
  );
}
