import type { BrowserElementPick, BrowserElementPickState } from "@mesthibot/contracts/ipc";
import { createSignal, onCleanup, untrack } from "solid-js";

export interface ElementPickApi {
  startElementPick(tabId: string): Promise<void>;
  elementPickResult(tabId: string): Promise<BrowserElementPickState>;
  cancelElementPick(tabId: string): Promise<void>;
}

export type ElementCommentPhase =
  | { phase: "idle" }
  | { phase: "picking"; tabId: string }
  | { phase: "writing"; tabId: string; pick: BrowserElementPick }
  | { phase: "sending"; tabId: string; pick: BrowserElementPick };

interface ElementCommentOptions {
  api: () => ElementPickApi | null;
  tabId: () => string | null;
  send: (message: string, image: File | null) => Promise<void>;
  message: (comment: string, pick: BrowserElementPick) => string;
  failed: (error: unknown) => void;
}

const POLL_MS = 400;
const PICK_LIMIT_MS = 180_000;

function imageFile(base64: string | null): File | null {
  if (!base64) return null;
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  return new File([bytes], "element.png", { type: "image/png" });
}

export interface SentElementComment {
  number: number;
  comment: string;
  element: string;
  width: number;
}

export function createElementComment(options: ElementCommentOptions) {
  const [phase, setPhase] = createSignal<ElementCommentPhase>({ phase: "idle" });
  const [sent, setSent] = createSignal<readonly SentElementComment[]>([]);
  let timer: number | undefined;

  const stopPolling = () => {
    if (timer !== undefined) window.clearTimeout(timer);
    timer = undefined;
  };

  function poll(api: ElementPickApi, tabId: string, until: number): void {
    timer = window.setTimeout(() => {
      timer = undefined;
      const current = untrack(phase);
      if (current.phase !== "picking" || current.tabId !== tabId) return;
      if (Date.now() > until) {
        void api.cancelElementPick(tabId).catch(() => undefined);
        setPhase({ phase: "idle" });
        return;
      }
      void api.elementPickResult(tabId).then(
        (result) => {
          const latest = untrack(phase);
          if (latest.phase !== "picking" || latest.tabId !== tabId) return;
          if (result.state === "pending") poll(api, tabId, until);
          else if (result.state === "done") setPhase({ phase: "writing", tabId, pick: result.pick });
          else setPhase({ phase: "idle" });
        },
        (error: unknown) => {
          setPhase({ phase: "idle" });
          options.failed(error);
        },
      );
    }, POLL_MS);
  }

  async function start(): Promise<void> {
    const api = options.api();
    const tabId = options.tabId();
    if (!api || !tabId || untrack(phase).phase !== "idle") return;
    setPhase({ phase: "picking", tabId });
    try {
      await api.startElementPick(tabId);
      poll(api, tabId, Date.now() + PICK_LIMIT_MS);
    } catch (error) {
      setPhase({ phase: "idle" });
      options.failed(error);
    }
  }

  function cancel(): void {
    const current = untrack(phase);
    stopPolling();
    setPhase({ phase: "idle" });
    if (current.phase === "picking")
      void options
        .api()
        ?.cancelElementPick(current.tabId)
        .catch(() => undefined);
  }

  async function send(comment: string): Promise<void> {
    const current = untrack(phase);
    if (current.phase !== "writing" || comment.trim().length === 0) return;
    setPhase({ ...current, phase: "sending" });
    try {
      await options.send(options.message(comment.trim(), current.pick), imageFile(current.pick.image));
      const element = current.pick.text ? `<${current.pick.tag}> ${current.pick.text}` : `<${current.pick.tag}>`;
      setSent((list) => [
        ...list,
        { number: list.length + 1, comment: comment.trim(), element, width: current.pick.viewportWidth },
      ]);
      setPhase({ phase: "idle" });
    } catch (error) {
      setPhase({ ...current, phase: "writing" });
      options.failed(error);
    }
  }

  onCleanup(cancel);

  return { phase, sent, start, cancel, send };
}
