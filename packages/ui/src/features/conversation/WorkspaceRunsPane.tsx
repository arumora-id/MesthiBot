import type { WorkspaceRun, WorkspaceRunStatus, WorkspaceRunsState } from "@mesthibot/contracts/ipc";
import type { AppTextKey } from "@mesthibot/i18n";
import { Button, Globe2, Play, Square } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import "./workspace-changes.css";
import "./workspace-runs.css";

export interface WorkspaceRunsPaneProps {
  state: WorkspaceRunsState | undefined;
  error: string | null;
  selectedRunId: string | null;
  log: string | null;
  busy: boolean;
  canRun: boolean;
  resizer?: JSX.Element;
  onRefresh: () => void;
  onStart: (scriptId: string) => void;
  onStop: (runId: string) => void;
  onSelect: (runId: string) => void;
  onPreview?: ((port: number) => void) | undefined;
  publish?: JSX.Element;
}

const STATUS_LABELS = {
  running: "conversation.workspaceRuns.running",
  succeeded: "conversation.workspaceRuns.succeeded",
  failed: "conversation.workspaceRuns.failed",
  stopped: "conversation.workspaceRuns.stopped",
} as const satisfies Record<WorkspaceRunStatus, AppTextKey>;

function runTime(run: WorkspaceRun): string {
  return new Date(run.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function WorkspaceRunsPane(props: WorkspaceRunsPaneProps) {
  const { t } = useText();
  const scripts = () => props.state?.scripts ?? [];
  const runs = () => props.state?.runs ?? [];

  return (
    <aside
      id="workspace-runs-panel"
      class="browser-panel workspace-changes-pane"
      aria-label={t("conversation.sidePanel.pane.run")}
    >
      {props.resizer}
      <div class="workspace-changes-scroll">
        <div class="workspace-changes-toolbar">
          <p class="workspace-changes-title">{t("conversation.workspaceRuns.title")}</p>
          <Button variant="ghost" size="sm" disabled={props.busy} onClick={() => props.onRefresh()}>
            {t("conversation.workspaceRuns.refresh")}
          </Button>
        </div>
        <Show when={props.error}>{(error) => <p class="workspace-changes-error">{error()}</p>}</Show>
        <Show
          when={props.state !== undefined}
          fallback={<p class="workspace-changes-empty">{t("conversation.workspaceRuns.loading")}</p>}
        >
          <p class="workspace-runs-heading">{t("conversation.workspaceRuns.scripts")}</p>
          <Show
            when={scripts().length > 0}
            fallback={<p class="workspace-changes-empty">{t("conversation.workspaceRuns.noScripts")}</p>}
          >
            <ul class="workspace-changes-list" aria-label={t("conversation.workspaceRuns.scripts")}>
              <For each={scripts()}>
                {(script) => (
                  <li class="workspace-runs-script">
                    <span class="workspace-runs-script-text">
                      <span class="workspace-runs-script-label">{script.label}</span>
                      <code class="workspace-runs-command">{script.command}</code>
                    </span>
                    <Show when={props.canRun}>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={props.busy}
                        aria-label={t("conversation.workspaceRuns.start", { name: script.label })}
                        title={t("conversation.workspaceRuns.start", { name: script.label })}
                        onClick={() => props.onStart(script.id)}
                      >
                        <Play aria-hidden="true" />
                      </Button>
                    </Show>
                  </li>
                )}
              </For>
            </ul>
          </Show>
          <Show when={runs().length > 0}>
            <p class="workspace-runs-heading">{t("conversation.workspaceRuns.history")}</p>
            <ul class="workspace-changes-list" aria-label={t("conversation.workspaceRuns.history")}>
              <For each={runs()}>
                {(run) => (
                  <li class="workspace-runs-run">
                    <div class="workspace-runs-run-main">
                      <Button
                        variant="ghost"
                        class="workspace-changes-row"
                        aria-current={props.selectedRunId === run.runId ? "true" : undefined}
                        onClick={() => props.onSelect(run.runId)}
                      >
                        <span class="workspace-runs-status" data-status={run.status}>
                          {t(STATUS_LABELS[run.status])}
                        </span>
                        <span class="workspace-changes-path">{run.command}</span>
                        <span class="workspace-runs-time">{runTime(run)}</span>
                      </Button>
                      <Show when={props.canRun && run.status === "running"}>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={props.busy}
                          aria-label={t("conversation.workspaceRuns.stop")}
                          title={t("conversation.workspaceRuns.stop")}
                          onClick={() => props.onStop(run.runId)}
                        >
                          <Square aria-hidden="true" />
                        </Button>
                      </Show>
                    </div>
                    <Show when={props.onPreview && run.status === "running" && run.ports.length > 0}>
                      <div class="workspace-runs-ports">
                        <For each={run.ports}>
                          {(port) => (
                            <Button variant="secondary" size="sm" onClick={() => props.onPreview?.(port)}>
                              <Globe2 aria-hidden="true" />
                              {t("conversation.workspaceRuns.preview", { port: String(port) })}
                            </Button>
                          )}
                        </For>
                      </div>
                    </Show>
                  </li>
                )}
              </For>
            </ul>
          </Show>
          <Show when={props.selectedRunId && props.log !== null}>
            <pre class="workspace-changes-diff workspace-runs-log">
              {props.log || t("conversation.workspaceRuns.noOutput")}
            </pre>
          </Show>
        </Show>
        {props.publish}
      </div>
    </aside>
  );
}
