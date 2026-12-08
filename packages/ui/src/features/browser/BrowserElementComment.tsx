import type { BrowserElementPick } from "@mesthibot/contracts/ipc";
import { Button, Textarea } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import { createSignal, Show } from "solid-js";

export interface BrowserElementCommentProps {
  phase: "idle" | "picking" | "writing" | "sending";
  pick: BrowserElementPick | null;
  onCancel: () => void;
  onSend: (comment: string) => void;
}

const COMMENT_LIMIT = 4_000;

export function BrowserElementComment(props: BrowserElementCommentProps) {
  const { t } = useText();
  const [comment, setComment] = createSignal("");
  const label = () => {
    const pick = props.pick;
    if (!pick) return "";
    return pick.text ? `<${pick.tag}> ${pick.text}` : `<${pick.tag}>`;
  };

  return (
    <Show when={props.phase !== "idle"}>
      <section class="browser-element-comment" aria-label={t("browser.elementComment.label")}>
        <Show
          when={props.pick}
          fallback={
            <div class="browser-element-comment-row">
              <p class="browser-element-comment-hint">{t("browser.elementComment.picking")}</p>
              <Button variant="ghost" size="sm" onClick={() => props.onCancel()}>
                {t("browser.elementComment.cancel")}
              </Button>
            </div>
          }
        >
          {(pick) => (
            <>
              <div class="browser-element-comment-target">
                <Show when={pick().image}>
                  {(image) => (
                    <img
                      class="browser-element-comment-image"
                      src={`data:image/png;base64,${image()}`}
                      alt={t("browser.elementComment.imageAlt")}
                    />
                  )}
                </Show>
                <span class="browser-element-comment-element">{label()}</span>
              </div>
              <Textarea
                value={comment()}
                maxlength={COMMENT_LIMIT}
                rows={3}
                aria-label={t("browser.elementComment.input")}
                placeholder={t("browser.elementComment.placeholder")}
                disabled={props.phase === "sending"}
                onInput={(event) => setComment(event.currentTarget.value)}
              />
              <div class="browser-element-comment-row">
                <Button
                  size="sm"
                  disabled={props.phase === "sending" || comment().trim().length === 0}
                  onClick={() => {
                    props.onSend(comment());
                    setComment("");
                  }}
                >
                  {t("browser.elementComment.send")}
                </Button>
                <Button variant="ghost" size="sm" disabled={props.phase === "sending"} onClick={() => props.onCancel()}>
                  {t("browser.elementComment.cancel")}
                </Button>
              </div>
            </>
          )}
        </Show>
      </section>
    </Show>
  );
}
