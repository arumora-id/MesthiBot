import type { BrowserElementPick } from "@mesthibot/contracts/ipc";
import { BROWSER_ELEMENT_PICK_CAPABILITY } from "@mesthibot/contracts/team-protocol/browser-element-pick-v1";
import BrowserFullView from "@mesthibot/ui/features/browser/BrowserFullView";
import BrowserLocalSignInDialog from "@mesthibot/ui/features/browser/BrowserLocalSignInDialog";
import type { BrowserPageMenu } from "@mesthibot/ui/features/browser/browser-page-cover";
import { useText } from "@mesthibot/ui/text";
import { createMemo, onCleanup, Show } from "solid-js";
import { actionToast } from "../../action-toast";
import { browserSessionHistory, canReopenBrowserTab } from "../browser/browser-tab-session";
import { serverSupportsCapability } from "../servers/server-capabilities";
import { BrowserDockAdapter } from "./BrowserDockAdapter";
import { createElementComment, type ElementPickApi } from "./browser-element-comment";
import { createBrowserFullViewControls } from "./browser-full-view-controls";
import { browserTeachFile, browserTeachSteps } from "./browser-teach-message";
import { conversationPort } from "./conversation-port";
import { conversationRuntime } from "./conversation-runtime";
import { useConversationViewScope } from "./conversation-scope";

export interface BrowserPaneMode {
  open: boolean;
  coveringMenus: readonly (BrowserPageMenu | undefined)[];
}

export default function BrowserFullViewAdapter(adapter: { pane?: BrowserPaneMode | undefined }) {
  const {
    props,
    activeBrowserTab,
    browserControlForTab,
    browserControllerForTab,
    browserExpandedOpen,
    browserTabOwner,
    navigateBrowserTab,
    openBrowserAddress,
    browserCanDetach,
    openBrowserWindow,
    reloadBrowserTab,
    stopBrowserTab,
    answerBrowserHttpSignIn,
    setActiveRightPanel,
    setBrowserSurfaceElement,
    setBrowserPaneSurfaceElement,
    releaseBrowserPaneSurface,
    showBrowserPip,
    localSignIn,
    browserTeach,
    closeBrowserTeach,
    startBrowserTeach,
    stopBrowserTeach,
    sendCardFile,
    addPageText,
  } = useConversationViewScope();
  const { t } = useText();
  const controls = createBrowserFullViewControls();
  const windowOpener = () => (browserCanDetach() ? openBrowserWindow : undefined);

  async function saveTeach() {
    const steps = await stopBrowserTeach(true);
    if (!steps) return;
    const message = t("browser.teach.message");
    if (await sendCardFile(message, browserTeachFile(t, steps))) return;
    addPageText(`${message}\n\n${browserTeachSteps(t, steps)}`);
  }
  const teach = createMemo(() => {
    const current = browserTeach();
    const name = props.agent?.name;
    if (!current || name === undefined) return undefined;
    return {
      agentName: name,
      pending: current.pending,
      startedAt: current.phase === "recording" ? current.startedAt : null,
      onStart: () => void startBrowserTeach(),
      onSave: () => void saveTeach(),
      onClose: () => (current.phase === "recording" ? void stopBrowserTeach(false) : closeBrowserTeach()),
    };
  });

  const elementPickApi = (): ElementPickApi | null => {
    if (!props.agent) return null;
    if (props.server?.kind === "remote" && !serverSupportsCapability(props.server, BROWSER_ELEMENT_PICK_CAPABILITY))
      return null;
    const { startElementPick, elementPickResult, cancelElementPick } = conversationRuntime(props).browser;
    if (!startElementPick || !elementPickResult || !cancelElementPick) return null;
    return { startElementPick, elementPickResult, cancelElementPick };
  };
  const commentMessage = (comment: string, pick: BrowserElementPick) => {
    const details = t("browser.elementComment.details", {
      url: pick.url,
      tag: `<${pick.tag}>`,
      selector: pick.selector,
      width: String(pick.viewportWidth),
    });
    const text = pick.text ? `\n${t("browser.elementComment.elementText", { text: pick.text })}` : "";
    return `${t("browser.elementComment.message", { comment })}\n\n${details}${text}`;
  };
  const elementComment = createElementComment({
    api: elementPickApi,
    tabId: () => activeBrowserTab()?.id ?? null,
    message: commentMessage,
    send: async (message, image) => {
      if (image && (await sendCardFile(message, image))) return;
      addPageText(message);
    },
    failed: (error) => actionToast.error(error instanceof Error ? error.message : String(error)),
  });
  const elementCommentControl = () => {
    if (!elementPickApi()) return undefined;
    const current = elementComment.phase();
    return {
      phase: current.phase,
      pick: current.phase === "writing" || current.phase === "sending" ? current.pick : null,
      onStart: () => void elementComment.start(),
      onCancel: elementComment.cancel,
      onSend: (comment: string) => void elementComment.send(comment),
    };
  };

  let paneSurface: HTMLDivElement | undefined;
  const setPaneSurface = (element: HTMLDivElement | undefined) => {
    paneSurface = element;
    setBrowserPaneSurfaceElement(element);
  };
  if (adapter.pane) onCleanup(() => releaseBrowserPaneSurface(paneSurface));
  else onCleanup(localSignIn.cancel);
  const full = () => adapter.pane === undefined;

  return (
    <BrowserFullView
      open={adapter.pane ? adapter.pane.open : browserExpandedOpen()}
      pane={adapter.pane !== undefined}
      coveringMenus={adapter.pane?.coveringMenus}
      macWindowControls={props.platform === "darwin"}
      shortcuts={props.runtime || !full() ? undefined : props.platform === "darwin" ? "mac" : "pc"}
      tabs={controls.tabs()}
      activeTab={activeBrowserTab()}
      history={browserSessionHistory(controls.serverId())}
      canReopen={canReopenBrowserTab(controls.serverId())}
      controlForTab={browserControlForTab}
      controllerForTab={browserControllerForTab}
      ownerForTab={browserTabOwner}
      profileForTab={controls.profileForTab}
      onActivateTab={controls.activateTab}
      onCloseTabs={controls.closeTabs}
      onNewTab={controls.newTab}
      onDuplicateTab={controls.duplicateTab}
      onMoveTab={controls.moveTab}
      onReopenTab={controls.reopenTab}
      onReload={(tabId) => void reloadBrowserTab(tabId)}
      onStop={(tabId) => void stopBrowserTab(tabId)}
      onNavigate={(tabId, direction) => void navigateBrowserTab(tabId, direction)}
      onOpenAddress={(url, tabId) => void openBrowserAddress(url, tabId === undefined)}
      canEnterPip={browserCanDetach()}
      canOpenWindow={browserCanDetach()}
      onSurface={full() ? setBrowserSurfaceElement : setPaneSurface}
      liveViewTabId={
        props.server?.kind === "remote" && serverSupportsCapability(props.server, "browser-view")
          ? (activeBrowserTab()?.id ?? null)
          : null
      }
      liveViewRuntime={props.browserRuntime ?? conversationPort().browser}
      liveViewClipboard={serverSupportsCapability(props.server, "browser-view-clipboard")}
      onBack={() => setActiveRightPanel("browser")}
      onOpenFullView={full() ? undefined : () => setActiveRightPanel("browser-expanded")}
      onEnterPip={props.runtime ? () => undefined : showBrowserPip}
      onOpenWindow={windowOpener()}
      onSignInLocally={full() && localSignIn.canStart(activeBrowserTab()) ? localSignIn.start : undefined}
      onHttpSignIn={
        props.server?.kind !== "remote" || serverSupportsCapability(props.server, "browser-http-sign-in")
          ? answerBrowserHttpSignIn
          : undefined
      }
      teach={full() ? teach() : undefined}
      elementComment={elementCommentControl()}
      dock={
        <Show when={full()}>
          <BrowserDockAdapter tab={activeBrowserTab()} overlay={!props.runtime && props.server?.kind === "local"} />
        </Show>
      }
      dialogs={
        <Show when={full() && localSignIn.state()}>
          {(current) => (
            <BrowserLocalSignInDialog
              open
              site={current().site}
              server={props.server?.name ?? ""}
              windowOpen={current().windowOpen}
              pending={current().pending}
              error={current().error}
              onReopen={() => localSignIn.reopen(current().tabId, current().url)}
              onCancel={localSignIn.cancel}
              onDone={localSignIn.finish}
            />
          )}
        </Show>
      }
    />
  );
}
