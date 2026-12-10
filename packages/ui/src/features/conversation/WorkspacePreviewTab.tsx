import type { BrowserElementPick } from "@mesthibot/contracts/ipc";
import { Badge, Button, Globe2, MessageSquarePlus } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, For, onSettled, Show } from "solid-js";
import { BrowserElementComment } from "../browser/BrowserElementComment";
import { type BrowserPreviewWidth, BrowserWidthPicker } from "../browser/BrowserWidthPicker";
import "./workspace-preview.css";

export interface WorkspacePreviewServer {
  label: string;
  port: number;
}

export interface WorkspacePreviewComment {
  number: number;
  comment: string;
  element: string;
  width: number;
}

export interface WorkspacePreviewCommentControl {
  phase: "idle" | "picking" | "writing" | "sending";
  pick: BrowserElementPick | null;
  onStart: () => void;
  onCancel: () => void;
  onSend: (comment: string) => void;
}

export interface WorkspacePreviewTabProps {
  servers: readonly WorkspacePreviewServer[];
  hasPage: boolean;
  comment?: WorkspacePreviewCommentControl | undefined;
  comments: readonly WorkspacePreviewComment[];
  onOpenServer: (port: number) => void;
  onShowHere?: (() => void) | undefined;
  browser: (width: BrowserPreviewWidth) => JSX.Element;
}

export function WorkspacePreviewTab(props: WorkspacePreviewTabProps) {
  const { t } = useText();
  const [width, setWidth] = createSignal<BrowserPreviewWidth>(null);
  const [available, setAvailable] = createSignal(0);
  let frame: HTMLDivElement | undefined;
  onSettled(() => {
    if (!frame) return;
    const observer = new ResizeObserver(() => setAvailable(frame?.clientWidth ?? 0));
    observer.observe(frame);
    setAvailable(frame.clientWidth);
    return () => observer.disconnect();
  });
  createEffect(
    () => {
      const current = width();
      return current !== null && available() > 0 && current > available();
    },
    (tooWide) => {
      if (tooWide) setWidth(null);
    },
  );

  return (
    <div class="workspace-preview">
      <div class="workspace-preview-toolbar">
        <Show
          when={props.servers.length > 0}
          fallback={<span class="workspace-preview-muted">{t("conversation.workspacePreview.noServer")}</span>}
        >
          <For each={props.servers}>
            {(server) => (
              <Button variant="ghost" size="xs" onClick={() => props.onOpenServer(server.port)}>
                <Globe2 aria-hidden="true" />
                {`localhost:${server.port}`}
                <Badge variant="success-light">{server.label}</Badge>
              </Button>
            )}
          </For>
        </Show>
        <span class="workspace-panel-spacer" />
        <Show when={props.hasPage}>
          <BrowserWidthPicker value={width()} available={available()} onChange={setWidth} />
        </Show>
      </div>
      <div class="workspace-preview-frame" ref={(element) => (frame = element)}>
        <Show
          when={!props.onShowHere}
          fallback={
            <div class="workspace-preview-empty">
              <p>{t("conversation.workspacePreview.elsewhere")}</p>
              <Button variant="secondary" size="sm" onClick={() => props.onShowHere?.()}>
                {t("conversation.workspacePreview.showHere")}
              </Button>
            </div>
          }
        >
          {props.browser(width())}
        </Show>
      </div>
      <Show when={props.hasPage && props.comment}>
        {(comment) => (
          <>
            <div class="workspace-preview-toolbar">
              <Button
                size="sm"
                disabled={comment().phase !== "idle"}
                title={t("browser.elementComment.start")}
                onClick={() => comment().onStart()}
              >
                <MessageSquarePlus aria-hidden="true" />
                {t("browser.elementComment.button")}
              </Button>
              <span class="workspace-panel-spacer" />
              <span class="workspace-preview-muted">{t("conversation.workspacePreview.commentHint")}</span>
            </div>
            <BrowserElementComment
              phase={comment().phase}
              pick={comment().pick}
              onCancel={() => comment().onCancel()}
              onSend={(text) => comment().onSend(text)}
            />
          </>
        )}
      </Show>
      <Show when={props.comments.length > 0}>
        <ol class="workspace-preview-comments" aria-label={t("conversation.workspacePreview.comments")}>
          <For each={props.comments}>
            {(item) => (
              <li class="workspace-preview-comment">
                <span class="workspace-preview-pin" aria-hidden="true">
                  {item.number}
                </span>
                <span class="workspace-preview-comment-text">
                  <span>{item.comment}</span>
                  <span class="workspace-preview-muted">
                    {t("conversation.workspacePreview.commentMeta", {
                      width: String(item.width),
                      element: item.element,
                    })}
                  </span>
                </span>
              </li>
            )}
          </For>
        </ol>
      </Show>
    </div>
  );
}
