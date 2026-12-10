import {
  type BrowserElementPick,
  LOCAL_SERVER_ID,
  type ServerSummary,
  type WorkspaceDirectory,
  type WorkspaceTurnChanges,
  type WorkspaceTurnSummary,
} from "@mesthibot/contracts/ipc";
import { AGENT_MEMORY_LIMIT_CAPABILITY } from "@mesthibot/contracts/team-protocol/agent-memory-limit-v1";
import { AGENT_NOTIFICATION_LEVELS_CAPABILITY } from "@mesthibot/contracts/team-protocol/agent-notification-levels-v1";
import { AGENT_TOOL_POLICY_CAPABILITY } from "@mesthibot/contracts/team-protocol/agent-tool-policy-v1";
import { BROWSER_ELEMENT_PICK_CAPABILITY } from "@mesthibot/contracts/team-protocol/browser-element-pick-v1";
import { BROWSER_PROFILES_CAPABILITY } from "@mesthibot/contracts/team-protocol/browser-profiles-v1";
import { ROUTINE_RUN_COMMAND_CAPABILITY } from "@mesthibot/contracts/team-protocol/routine-run-command-v1";
import { WORKSPACE_CHANGES_HISTORY_CAPABILITY } from "@mesthibot/contracts/team-protocol/workspace-changes-history-v1";
import { WORKSPACE_CHANGES_CAPABILITY } from "@mesthibot/contracts/team-protocol/workspace-changes-v1";
import { WORKSPACE_DATABASE_CAPABILITY } from "@mesthibot/contracts/team-protocol/workspace-database-v1";
import { WORKSPACE_DIRECTORY_CAPABILITY } from "@mesthibot/contracts/team-protocol/workspace-directory-v1";
import { WORKSPACE_PUBLISH_CAPABILITY } from "@mesthibot/contracts/team-protocol/workspace-publish-v1";
import { WORKSPACE_QA_CAPABILITY } from "@mesthibot/contracts/team-protocol/workspace-qa-v1";
import { WORKSPACE_RUNS_CAPABILITY } from "@mesthibot/contracts/team-protocol/workspace-runs-v1";
import { classifyFailure } from "@mesthibot/telemetry";
import { PanelResizer } from "@mesthibot/ui/components/PanelResizer";
import { settingsPanelMaxWidth } from "@mesthibot/ui/components/SettingsPanel";
import {
  BrowserPageCover,
  type BrowserPageMenu,
  type CoverBrowserPage,
} from "@mesthibot/ui/features/browser/browser-page-cover";
import { BROWSER_NEW_TAB_URL, browserDisplayUrl } from "@mesthibot/ui/features/browser/browser-suggestions";
import type { AgentRoleCalls } from "@mesthibot/ui/features/conversation/AgentRoleRow";
import {
  type SidePanelBrowsers,
  SidePanelHeader,
  SidePanelLauncher,
  type SidePanelMove,
  type SidePanelPane,
  type SidePanelPaneBadge,
  SidePanelToggle,
} from "@mesthibot/ui/features/conversation/SidePanel";
import { SideQuestionPanel } from "@mesthibot/ui/features/conversation/SideQuestionPanel";
import { SubagentPanel } from "@mesthibot/ui/features/conversation/Subagents";
import { ThreadsPane } from "@mesthibot/ui/features/conversation/threads/ThreadsPane";
import { VoicePill } from "@mesthibot/ui/features/conversation/VoicePill";
import { WorkspaceChangesPane } from "@mesthibot/ui/features/conversation/WorkspaceChangesPane";
import { WorkspaceDatabasePane } from "@mesthibot/ui/features/conversation/WorkspaceDatabasePane";
import { WorkspaceFilesTab } from "@mesthibot/ui/features/conversation/WorkspaceFilesTab";
import {
  WorkspacePanel,
  type WorkspacePanelTabInfo,
  type WorkspaceTab,
} from "@mesthibot/ui/features/conversation/WorkspacePanel";
import { WorkspacePreviewTab } from "@mesthibot/ui/features/conversation/WorkspacePreviewTab";
import { WorkspacePublishSection } from "@mesthibot/ui/features/conversation/WorkspacePublishSection";
import { WorkspaceQaPane } from "@mesthibot/ui/features/conversation/WorkspaceQaPane";
import { WorkspaceRunsPane } from "@mesthibot/ui/features/conversation/WorkspaceRunsPane";
import { McpSignInRelayDialog } from "@mesthibot/ui/features/settings/McpSignInPage";
import { useText } from "@mesthibot/ui/text";
import { actionToast } from "../../action-toast";
import { useChatBubbleStyle } from "../../chat-bubble-style-preference";
import {
  readSidePanelWidth,
  resetSidePanelWidth,
  SIDE_PANEL_DEFAULT,
  saveSidePanelWidth,
} from "../../components/side-panel-width";
import { deviceQuoteShortcut } from "../../send-shortcut-preference";
import { type AgentTemplatePublishCalls, agentTemplatesPort } from "../agent-templates/agent-templates-port";
import { createPublishAgent } from "../agent-templates/PublishAgent";
import { desktopBrowserProfileCalls } from "../browser/browser-profiles-port";
import { moveBrowserTab, orderedBrowserTabs } from "../browser/browser-tab-session";
import type { AgentFilesOptions } from "../files/AgentFilesSettings";
import type { ChatFilesSource } from "../files/ChatFilesPanel";
import { canManageStorage, serverHasChannelStorage, serverHasStorage } from "../files/storage-usage";
import { serverCanAdminister, serverCanManageMcp, serverSupportsCapability } from "../servers/server-capabilities";
import { codexLiveAccess } from "../speech/codex-live-access";
import { speechPort } from "../speech/speech-port";
import { cycleSpeechSpeed, speechSpeed } from "../speech/speech-speed";
import { openedAttachmentUrl } from "./attachment-preview";
import { createElementComment, type ElementPickApi } from "./browser-element-comment";
import { ConversationSideThread } from "./ConversationSideThread";
import { isChatVisualAppShortcut } from "./chat-visual-shortcuts";
import { htmlAttachmentPageUrl, htmlFilePageHtml } from "./chat-visual-url";
import { useConversationController } from "./conversation-controller-context";
import { type AgentNotificationLevelCalls, conversationRuntime } from "./conversation-runtime";
import { useConversationViewScope } from "./conversation-scope";
import { agentSkillsMode } from "./installed-skills-source";
import { desktopChatEventRoutinesApi } from "./routine-webhooks-api";
import type { RoutineResultsCalls } from "./routines-port";
import { pageTabsShown, showPageTabs } from "./side-panel-page-tabs";
import { useSidePanelToggle } from "./side-panel-toggle";
import {
  lowerSplitShare,
  SIDE_MAIN_GROUP_MIN,
  SIDE_SPLIT_MIN,
  saveSideSplitLayout,
  setLowerSplitShare,
  setSideSplitShare,
  sideSplitShare,
} from "./side-split-layout";
import { type CodexLivePort, createCodexLiveConversation } from "./stores/codex-live-conversation-store";
import { MAX_SIDE_SPLITS } from "./stores/panels-store";
import type { VoiceConversationKind } from "./stores/voice-session-store";
import { useVoiceTalkKey } from "./voice-talk-key";
import { setVoiceTalkMode, useVoiceTalkMode } from "./voice-talk-mode";
import { changesAutoOpen, setChangesAutoOpen } from "./workspace-changes-auto-open";
import { createWorkspaceDatabaseController, type WorkspaceDatabaseApi } from "./workspace-database-controller";
import { createWorkspacePublishController, type WorkspacePublishApi } from "./workspace-publish-controller";
import { createWorkspaceQaController, type WorkspaceQaApi } from "./workspace-qa-controller";
import { createWorkspaceRunsController, type WorkspaceRunsApi } from "./workspace-runs-controller";

const loadAgentSettingsPanel = () => import("./AgentSettingsPanel");
const AUTO_OPEN_MIN_WIDTH = 1040;

import { type HostFolderPick, HostFolderPicker } from "@mesthibot/ui/features/conversation/HostFolderPicker";
import { Portal } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, Loading, lazy, onSettled, Show, untrack } from "solid-js";
import {
  agentFolderCalls,
  agentInstructionsCalls,
  browseHostFolders,
  type HostFolderPickFn,
  remoteAgentFolderCalls,
} from "./agent-folders-port";
import { conversationPort } from "./conversation-port";
import { conversationOwnerId } from "./stores/composer-store";

function VoiceConversationPane(pill: VoicePillPresence) {
  const controller = useConversationController();
  const { props, channel } = useConversationViewScope();
  const running = untrack(() => {
    const ownerId = conversationOwnerId(props);
    return ownerId ? controller.voiceSessions.running(ownerId) : null;
  });
  if (channel) return <VoiceConversation kind={running ?? "transcribed"} open={pill.open} onClosed={pill.onClosed} />;
  const runtimeLive = untrack(() => props.runtime?.liveVoice);
  if (runtimeLive) {
    const liveKind: VoiceConversationKind = running ?? "codex-live";
    return <VoiceConversation kind={liveKind} port={runtimeLive} open={pill.open} onClosed={pill.onClosed} />;
  }
  const codex = untrack(
    () =>
      (props.server?.kind !== "remote" || serverSupportsCapability(props.server, "live-voice-v1")) &&
      codexLiveAccess(props.agentStatus.providers) !== "signIn",
  );
  const [kind, setKind] = createSignal<VoiceConversationKind | null>(running ?? (codex ? null : "transcribed"));
  if (!running && codex)
    void speechPort()
      .voice.getSpeechSettings()
      .then(
        (settings) => setKind(settings.codexLive ? "codex-live" : "transcribed"),
        () => setKind("transcribed"),
      );
  return (
    <Show when={kind()} keyed>
      {(next) => <VoiceConversation kind={next} open={pill.open} onClosed={pill.onClosed} />}
    </Show>
  );
}

interface VoicePillPresence {
  open: boolean;
  onClosed: () => void;
}

function VoiceConversation(paneProps: VoicePillPresence & { kind: VoiceConversationKind; port?: CodexLivePort }) {
  const controller = useConversationController();
  const { props, channel, startVoiceConversation, endVoiceConversation } = useConversationViewScope();
  const agentId = untrack(() => conversationOwnerId(props));
  if (!agentId) return null;
  const serverId = untrack(() => props.server?.id ?? LOCAL_SERVER_ID);
  const kind = untrack(() => paneProps.kind);
  const port = untrack(() => paneProps.port);
  const conversation = controller.voiceSessions.open(agentId, kind, () =>
    kind === "codex-live"
      ? createCodexLiveConversation({ agentId, serverId, ...(port ? { port } : {}) })
      : startVoiceConversation(agentId),
  );
  const talkMode = useVoiceTalkMode();
  createEffect(talkMode, (mode) => conversation.setTalkMode(mode));
  const talkKey = useVoiceTalkKey(() => props.platform);
  const transcribed = kind === "transcribed";
  const replySpeed = () => (transcribed ? speechSpeed() : undefined);
  const cycleSpeed = transcribed ? cycleSpeechSpeed : undefined;
  const pillAgent = () => (channel ? channel.voiceAgent() : props.agent);
  return (
    <Show when={pillAgent()}>
      {(agent) => (
        <VoicePill
          agent={agent()}
          phase={conversation.phase()}
          muted={conversation.muted()}
          levels={conversation.levels()}
          error={conversation.error()}
          downloadProgress={conversation.downloadProgress()}
          onToggleMute={conversation.toggleMute}
          talkMode={talkMode()}
          onTalkModeChange={setVoiceTalkMode}
          talkKey={talkKey()}
          talking={conversation.talking()}
          onTalkStart={conversation.startTalking}
          onTalkEnd={conversation.stopTalking}
          onTalkCancel={conversation.cancelTalking}
          onInterrupt={conversation.interrupt}
          onEnd={endVoiceConversation}
          speed={replySpeed()}
          onCycleSpeed={cycleSpeed}
          open={paneProps.open}
          onClosed={paneProps.onClosed}
        />
      )}
    </Show>
  );
}

export function ConversationPanels(panelProps: { onOpenUsage?: ((trigger: HTMLButtonElement) => void) | undefined }) {
  const controller = useConversationController();
  const bubbleStyle = useChatBubbleStyle();
  const {
    agentReady,
    activateBrowserTab,
    activeBrowserTab,
    allBrowserTabs,
    agentActivity,
    browserSidebarOpen,
    browserExpandedOpen,
    browserWindowShown,
    browserCanDetach,
    openBrowserWindow,
    browserTabs,
    closeShownSidePanelFile,
    closeBrowserTab,
    downloadSidebarFile,
    revealSidebarFile,
    conversationPanelElement,
    filePreviewOpen,
    openBrowserAddress,
    openExternalMessageUrl,
    openRoutineRunMessage,
    openSharedFile,
    previewAttachment,
    openSidebarFileExternally,
    openWorkspaceFolder,
    openWorkspaceFolderEntry,
    previewQuoteId,
    previewFileKey,
    previewWorkspaceAgentId,
    quoteSelection,
    addPreviewPageText,
    addPageText,
    setPreviewPageContext,
    sidebarFileBack,
    openSidebarFileBack,
    props,
    setActiveRightPanel,
    sidePanelWidth,
    setSidePanelWidth,
    handleRoutineSettingsRequest,
    sidebarFilePreview,
    settingsOpen,
    skillSettingsRequest,
    clearSkillSettingsRequest,
    instructionsSettingsRequest,
    agentSettingRowRequest,
    handleAgentSettingRowRequest,
    routineSettingsRequest,
    settingsModel,
    settingsProvider,
    settingsReasoning,
    updateRuntimeSettings,
    fastMode,
    ultrafast,
    fastModeChange,
    messageLinkRelay,
    openMessageLinkRelay,
    pasteMessageLinkRelay,
    cancelMessageLinkRelay,
    activeRightPanel,
    sideSplits,
    paneSplit,
    moveSidePanelPane,
    sidePanel,
    sidePanelOpen,
    setSidePanelMaximized,
    openSidePanelPane,
    toggleSidePanel,
    closeSidePanelPane,
    paneShown,
    workspaceTab,
    setWorkspaceTab,
    openWorkspaceFile,
    sendCardFile,
    setTurnChangesCard,
    openSidePanelFile,
    closeSidePanelFile,
    moveSidePanelFile,
    sideQuestion,
    setSideQuestionDraft,
    askSideQuestion,
    installedSkills,
    installedSkillsLoadFailed,
    mcpServers,
    voiceConversationOpen,
    panelSubagentId,
    shownPanelThreadId,
    openPanelThread,
    closePanelThread,
    movePanelThreadToChat,
    moveThreadToPanel,
    startNewThread,
    channel,
    replyJump,
  } = useConversationViewScope();
  const { t, errorMessage } = useText();
  const sidePanelToggle = useSidePanelToggle();
  const chatAgentKey = () => {
    const ownerId = conversationOwnerId(props);
    return ownerId ? `${props.server?.id ?? "local"}:${ownerId}` : null;
  };
  const voiceKey = () => (voiceConversationOpen() && chatAgentKey()) || null;
  const [voicePill, setVoicePill] = createSignal<{ key: string } | null>(null);
  const [voicePillClosing, setVoicePillClosing] = createSignal(false);
  createEffect(
    () => ({ key: voiceKey(), chat: chatAgentKey() }),
    ({ key, chat }) => {
      const shown = untrack(voicePill);
      if (key) {
        if (shown?.key !== key || untrack(voicePillClosing)) setVoicePill({ key });
        setVoicePillClosing(false);
      } else if (shown && shown.key === chat) setVoicePillClosing(true);
      else {
        setVoicePill(null);
        setVoicePillClosing(false);
      }
    },
  );
  const publishCalls = (): AgentTemplatePublishCalls => {
    if (props.runtime?.admin) return props.runtime.admin.agentTemplates;
    const server = props.server;
    if (server?.kind !== "remote") return agentTemplatesPort().agentTemplates;
    const { agent } = agentTemplatesPort();
    return {
      preview: (agentId) => agent.previewAgentTemplate(agentId, server.id),
      publish: (input) => agent.publishAgentTemplate(input, server.id),
      unpublish: (agentId) => agent.unpublishAgentTemplate(agentId, server.id),
    };
  };
  const publishAgent = createPublishAgent((url) => void conversationRuntime(props).openUrl(url), publishCalls);
  const localAgentDefaults = () => (props.server?.kind === "local" ? props.agentDefaults : undefined);
  const localFolderCalls = agentFolderCalls();
  const [folderPick, setFolderPick] = createSignal<
    (HostFolderPick & { serverId: string; agentId: string; done: (path: string | null) => void }) | null
  >(null);
  const finishFolderPick = (path: string | null) => {
    const pick = folderPick();
    setFolderPick(null);
    pick?.done(path);
  };
  const webFolderApi = createMemo(() => props.runtime?.agentFolders);
  const folderServerId = createMemo(() => {
    if (props.runtime) return webFolderApi() ? props.server?.id : undefined;
    return props.server?.kind === "remote" && serverCanAdminister(props.server, "agent-folders-v1")
      ? props.server.id
      : undefined;
  });
  const folderCalls = createMemo(() => {
    if (!props.runtime && props.server?.kind === "local") return localFolderCalls;
    const serverId = folderServerId();
    if (serverId === undefined) return undefined;
    const api = webFolderApi();
    const pick: HostFolderPickFn = (agentId, mode, start) =>
      new Promise((done) => {
        folderPick()?.done(null);
        const agentName = props.agent?.id === agentId ? props.agent.name : "";
        setFolderPick({ mode, agentName, start, serverId, agentId, done });
      });
    return remoteAgentFolderCalls(serverId, pick, api);
  });
  const browsePickFolders = (path: string | null) => {
    const pick = folderPick();
    if (!pick) return Promise.reject(new Error(t("agentSettings.folders.browse.failed")));
    return browseHostFolders(pick.serverId, pick.agentId, path, webFolderApi());
  };
  const openInstructionsLink = (url: string) => void openExternalMessageUrl(url);
  const localInstructions = { ...agentInstructionsCalls(), openLink: openInstructionsLink };
  const webInstructionsApi = createMemo(() => props.runtime?.agentInstructions);
  const instructionsServerId = createMemo(() => {
    if (props.runtime) return webInstructionsApi() ? props.server?.id : undefined;
    return props.server?.kind === "remote" && serverCanAdminister(props.server, "agent-instructions-v1")
      ? props.server.id
      : undefined;
  });
  const instructionsCalls = createMemo(() => {
    if (!props.runtime && props.server?.kind === "local") return localInstructions;
    const serverId = instructionsServerId();
    return serverId === undefined
      ? undefined
      : { ...agentInstructionsCalls(serverId, webInstructionsApi()), openLink: openInstructionsLink };
  });
  const routineRunCommand = createMemo(() => {
    if (props.runtime) return props.runtime.routineRunCommand;
    return serverCanAdminister(props.server, ROUTINE_RUN_COMMAND_CAPABILITY)
      ? window.mesthibot.agent.automationRunCommand
      : undefined;
  });
  const routineResultsServerId = createMemo((): string | RoutineResultsCalls | undefined => {
    if (props.runtime) return props.runtime.routineResultCalls;
    return props.server?.kind === "remote" && serverCanAdminister(props.server, "routine-results-v1")
      ? props.server.id
      : undefined;
  });
  const memoryLimitServerId = createMemo(() => {
    if (props.runtime) return props.runtime.agentMemoryLimit ? props.server?.id : undefined;
    return props.server?.kind === "remote" && serverCanAdminister(props.server, AGENT_MEMORY_LIMIT_CAPABILITY)
      ? props.server.id
      : undefined;
  });
  const readMemoryLimit = (serverId: string): Promise<number> => {
    const web = props.runtime?.agentMemoryLimit;
    if (props.runtime) return web ? web() : Promise.reject(new Error(t("conversation.panels.tryAgain")));
    return window.mesthibot.hostAdmin.getAgentMemoryLimit(serverId).then(({ limit }) => limit);
  };
  const [remoteMemoryLimit, setRemoteMemoryLimit] = createSignal<{ serverId: string; limit: number } | null>(null);
  createEffect(
    () => (settingsOpen() ? memoryLimitServerId() : undefined),
    (serverId) => {
      if (serverId === undefined) return;
      let current = true;
      untrack(() => readMemoryLimit(serverId)).then(
        (limit) => {
          if (current) setRemoteMemoryLimit({ serverId, limit });
        },
        () => {},
      );
      return () => {
        current = false;
      };
    },
  );
  const agentMemoryLimit = (): number | undefined => {
    if (props.server?.kind === "local") return props.agentMemoryLimit;
    const remote = remoteMemoryLimit();
    return remote && remote.serverId === memoryLimitServerId() ? remote.limit : undefined;
  };
  const canPublish = () =>
    props.runtime
      ? props.runtime.admin !== undefined && serverCanAdminister(props.server, "agent-publish-v1")
      : props.server?.kind === "local" ||
        (props.server?.kind === "remote" && serverCanAdminister(props.server, "agent-publish-v1"));
  const browserProfileServerId = createMemo(() =>
    props.server && serverSupportsCapability(props.server, BROWSER_PROFILES_CAPABILITY) ? props.server.id : undefined,
  );
  const browserProfileCalls = createMemo(() => {
    if (props.runtime) return props.runtime.browserProfiles;
    const serverId = browserProfileServerId();
    return serverId === undefined ? undefined : desktopBrowserProfileCalls(serverId);
  });
  const notificationLevelServerId = createMemo(() =>
    props.server && serverSupportsCapability(props.server, AGENT_NOTIFICATION_LEVELS_CAPABILITY)
      ? props.server.id
      : undefined,
  );
  const notificationLevelCalls = createMemo((): AgentNotificationLevelCalls | undefined => {
    const serverId = notificationLevelServerId();
    if (serverId === undefined) return undefined;
    const remote = props.runtime;
    if (remote) {
      const calls = remote.agentNotificationLevels;
      return calls ? { list: () => calls.list() } : undefined;
    }
    return {
      list: () => conversationPort().agent.listAgentNotificationLevels(serverId),
      subscribe: (listener) =>
        conversationPort().agent.onScopedEvent((scoped) => {
          if (scoped.serverId === serverId && scoped.event.type === "agent-notification-levels-changed")
            listener({ server: scoped.event.server, agents: scoped.event.agents });
        }),
    };
  });
  const openNotificationSettings = (trigger: HTMLElement) => {
    const serverId = props.server?.id;
    if (serverId) props.onOpenNotificationSettings?.(serverId, trigger);
  };
  const storageReachable = () => !props.runtime || props.runtime.storageCalls !== undefined;
  let browserPreviewTrigger: HTMLButtonElement | undefined;
  const filesSource = (): ChatFilesSource | undefined => {
    if (channel) return { scope: "channel", channelId: channel.id };
    const threadId = props.agent?.threadId;
    return threadId ? { scope: "conversation", conversationId: threadId } : undefined;
  };
  const filesServer = () => {
    const server = props.server;
    if (!storageReachable()) return undefined;
    if (channel) return serverHasChannelStorage(server) ? server : undefined;
    return serverHasStorage(server) ? server : undefined;
  };
  const filesTitle = () => channel?.name() ?? props.agent?.name ?? "this chat";
  const workspaceAgents = createMemo(() => {
    if (!serverSupportsCapability(props.server, WORKSPACE_DIRECTORY_CAPABILITY)) return [];
    if (!channel) return props.agent ? [props.agent] : [];
    const agentIds = channel.memberAgentIds();
    return props.agents.filter((agent) => agentIds.has(agent.id));
  });
  const openAgentWorkspace = (agentId: string) => openWorkspaceFolder(".", agentId, "tab");
  function showFileMessage(messageId: string) {
    if (channel) void replyJump.reveal(messageId, undefined, undefined);
    else void props.onOpenSearchMessage?.(messageId);
  }
  const workspaceChangesApi = () => {
    const agent = conversationRuntime(props).agent;
    const { latestWorkspaceChanges, workspaceFileDiff, undoWorkspaceTurn, commitWorkspace } = agent;
    if (!latestWorkspaceChanges || !workspaceFileDiff || !undoWorkspaceTurn || !commitWorkspace) return null;
    return { latestWorkspaceChanges, workspaceFileDiff, undoWorkspaceTurn, commitWorkspace };
  };
  const workspaceHistoryApi = () => {
    if (
      props.server?.kind === "remote" &&
      !serverSupportsCapability(props.server, WORKSPACE_CHANGES_HISTORY_CAPABILITY)
    )
      return null;
    const { workspaceTurns, workspaceTurnChanges, workspaceTurnFileDiff } = conversationRuntime(props).agent;
    if (!workspaceTurns || !workspaceTurnChanges || !workspaceTurnFileDiff) return null;
    return { workspaceTurns, workspaceTurnChanges, workspaceTurnFileDiff };
  };
  const workspaceRunsApi = (): WorkspaceRunsApi | null => {
    const agent = conversationRuntime(props).agent;
    const { workspaceRunsState, startWorkspaceRun, stopWorkspaceRun, workspaceRunLog } = agent;
    if (!workspaceRunsState || !startWorkspaceRun || !stopWorkspaceRun || !workspaceRunLog) return null;
    return { workspaceRunsState, startWorkspaceRun, stopWorkspaceRun, workspaceRunLog };
  };
  const channelBrowserPane = () => !channel || channel.browserOwner() !== null || browserTabs().length > 0;
  const workspaceDatabaseApi = (): WorkspaceDatabaseApi | null => {
    if (props.server?.kind === "remote" && !serverSupportsCapability(props.server, WORKSPACE_DATABASE_CAPABILITY))
      return null;
    const agent = conversationRuntime(props).agent;
    const { workspaceDatabaseState, saveDatabaseConnection, removeDatabaseConnection, databaseTables, databaseQuery } =
      agent;
    if (
      !workspaceDatabaseState ||
      !saveDatabaseConnection ||
      !removeDatabaseConnection ||
      !databaseTables ||
      !databaseQuery
    )
      return null;
    return { workspaceDatabaseState, saveDatabaseConnection, removeDatabaseConnection, databaseTables, databaseQuery };
  };
  const workspaceQaApi = (): WorkspaceQaApi | null => {
    if (props.server?.kind === "remote" && !serverSupportsCapability(props.server, WORKSPACE_QA_CAPABILITY))
      return null;
    const { workspaceQaState, saveQaItem, setQaStatus, removeQaItem } = conversationRuntime(props).agent;
    if (!workspaceQaState || !saveQaItem || !setQaStatus || !removeQaItem) return null;
    return { workspaceQaState, saveQaItem, setQaStatus, removeQaItem };
  };
  const changesAvailable = () =>
    workspaceChangesApi() !== null &&
    (props.server?.kind !== "remote" || serverSupportsCapability(props.server, WORKSPACE_CHANGES_CAPABILITY));
  const runsAvailable = () =>
    workspaceRunsApi() !== null &&
    (props.server?.kind !== "remote" || serverSupportsCapability(props.server, WORKSPACE_RUNS_CAPABILITY));
  const filesAvailable = () =>
    props.server?.kind !== "remote" || serverSupportsCapability(props.server, WORKSPACE_DIRECTORY_CAPABILITY);
  const workspaceTabs = createMemo((): WorkspaceTab[] => {
    if (!props.agent || channel) return [];
    const tabs: WorkspaceTab[] = [];
    if (filesAvailable()) tabs.push("files");
    if (changesAvailable()) tabs.push("changes");
    if (runsAvailable()) tabs.push("run");
    if (props.browserEnabled !== false && (changesAvailable() || runsAvailable())) tabs.push("preview");
    if (workspaceQaApi()) tabs.push("qa");
    if (workspaceDatabaseApi()) tabs.push("database");
    return tabs.some((tab) => tab !== "files") ? tabs : [];
  });
  const sidePanelPanes = createMemo((): SidePanelPane[] => [
    ...(props.browserEnabled !== false && channelBrowserPane() ? (["browser"] as const) : []),
    ...(filesServer() && filesSource() ? (["files"] as const) : []),
    ...(props.agent && !channel && props.threads ? (["threads"] as const) : []),
    ...(workspaceTabs().length > 0 ? (["workspace"] as const) : []),
    ...(props.agent || channel ? (["settings"] as const) : []),
  ]);
  const workspaceShown = () => paneShown("workspace");
  const workspaceTabShown = (tab: WorkspaceTab) => workspaceShown() && workspaceTab() === tab;
  const showWorkspaceTab = (tab: WorkspaceTab) => {
    setWorkspaceTab(tab);
    if (!workspaceShown()) openSidePanelPane("workspace");
  };
  const [workspaceChanges, setWorkspaceChanges] = createSignal<WorkspaceTurnChanges | null | undefined>(undefined);
  const [workspaceChangesError, setWorkspaceChangesError] = createSignal<string | null>(null);
  const [workspaceChangesPath, setWorkspaceChangesPath] = createSignal<string | null>(null);
  const [workspaceChangesDiff, setWorkspaceChangesDiff] = createSignal<string | null>(null);
  const [workspaceChangesBusy, setWorkspaceChangesBusy] = createSignal(false);
  const autoOpenKey = () => ({ serverId: props.server?.id ?? "local", agentId: props.agent?.id ?? "" });
  const [changesAutoOpenOn, setChangesAutoOpenOn] = createSignal(true);
  createEffect(autoOpenKey, ({ serverId, agentId }) => {
    setChangesAutoOpenOn(agentId ? changesAutoOpen(serverId, agentId) : true);
  });
  const toggleChangesAutoOpen = (enabled: boolean) => {
    const { serverId, agentId } = untrack(autoOpenKey);
    if (!agentId) return;
    setChangesAutoOpen(serverId, agentId, enabled);
    setChangesAutoOpenOn(enabled);
  };
  let wasWorking = false;
  createEffect(
    () => ({ working: agentActivity() === "Working", agentId: props.agent?.id ?? null }),
    ({ working, agentId }) => {
      const finished = wasWorking && !working;
      wasWorking = working;
      if (working) setTurnChangesCard(null);
      if (finished && agentId && untrack(workspaceTabs).includes("changes"))
        void readLatestTurnChanges(agentId).then(
          (changes) => {
            if (changes && changes.files.length > 0 && props.agent?.id === agentId) setTurnChangesCard(changes);
          },
          () => undefined,
        );
      if (!finished || !agentId || untrack(changesShown) || untrack(activeRightPanel) !== "none") return;
      if (!untrack(changesAutoOpenOn) || !untrack(workspaceTabs).includes("changes")) return;
      if ((untrack(conversationPanelElement)?.clientWidth ?? 0) < AUTO_OPEN_MIN_WIDTH) return;
      const api = workspaceChangesApi();
      if (!api) return;
      void api.latestWorkspaceChanges(agentId).then(
        (changes) => {
          if ((changes?.files.length ?? 0) === 0 || props.agent?.id !== agentId) return;
          if (untrack(activeRightPanel) === "none") showWorkspaceTab("changes");
        },
        () => undefined,
      );
    },
  );
  const readLatestTurnChanges = async (agentId: string) => {
    const history = workspaceHistoryApi();
    if (!history) return workspaceChangesApi()?.latestWorkspaceChanges(agentId) ?? null;
    const [latest] = await history.workspaceTurns(agentId);
    return latest ? history.workspaceTurnChanges({ agentId, turnId: latest.turnId }) : null;
  };
  const changesShown = () => workspaceShown() && workspaceTabs().includes("changes");
  const changesFailure = (error: unknown) =>
    setWorkspaceChangesError(error instanceof Error ? error.message : String(error));
  const [changeTurns, setChangeTurns] = createSignal<readonly WorkspaceTurnSummary[] | undefined>(undefined);
  const [chosenTurnId, setChosenTurnId] = createSignal<string | null>(null);
  const readWorkspaceChanges = async (agentId: string) => {
    const history = workspaceHistoryApi();
    const api = workspaceChangesApi();
    if (!history) {
      setChangeTurns(undefined);
      return api ? api.latestWorkspaceChanges(agentId) : null;
    }
    const turns = await history.workspaceTurns(agentId);
    if (props.agent?.id !== agentId) return null;
    setChangeTurns(turns);
    const chosen = untrack(chosenTurnId);
    const turnId = turns.some((turn) => turn.turnId === chosen) ? chosen : (turns[0]?.turnId ?? null);
    return turnId ? history.workspaceTurnChanges({ agentId, turnId }) : null;
  };
  const chooseWorkspaceTurn = (turnId: string) => {
    setChosenTurnId(turnId);
    setWorkspaceChangesPath(null);
    setWorkspaceChangesDiff(null);
    loadWorkspaceChanges();
  };
  const loadWorkspaceChanges = () => {
    const api = workspaceChangesApi();
    const agentId = props.agent?.id;
    if (!api || !agentId) return;
    setWorkspaceChangesError(null);
    void readWorkspaceChanges(agentId).then((changes) => {
      if (props.agent?.id !== agentId) return;
      setWorkspaceChanges(changes);
      const path = untrack(workspaceChangesPath);
      if (path && !changes?.files.some((file) => file.path === path)) {
        setWorkspaceChangesPath(null);
        setWorkspaceChangesDiff(null);
      }
    }, changesFailure);
  };
  createEffect(
    () => (changesShown() ? (props.agent?.id ?? null) : null),
    (agentId) => {
      if (!agentId) return;
      setWorkspaceChanges(undefined);
      setChosenTurnId(null);
      setWorkspaceChangesPath(null);
      setWorkspaceChangesDiff(null);
      loadWorkspaceChanges();
    },
  );
  const selectWorkspaceChange = (path: string) => {
    const api = workspaceChangesApi();
    const agentId = props.agent?.id;
    if (!api || !agentId) return;
    setWorkspaceChangesPath(path);
    setWorkspaceChangesDiff(null);
    const history = workspaceHistoryApi();
    const turnId = untrack(workspaceChanges)?.turnId;
    const read =
      history && turnId
        ? history.workspaceTurnFileDiff({ agentId, turnId, path })
        : api.workspaceFileDiff({ agentId, path });
    void read.then((diff) => {
      if (untrack(workspaceChangesPath) === path) setWorkspaceChangesDiff(diff);
    }, changesFailure);
  };
  const runWorkspaceChange = (operation: (agentId: string) => Promise<unknown>) => {
    const agentId = props.agent?.id;
    if (!agentId) return;
    setWorkspaceChangesBusy(true);
    setWorkspaceChangesError(null);
    void operation(agentId)
      .then(() => loadWorkspaceChanges(), changesFailure)
      .finally(() => setWorkspaceChangesBusy(false));
  };
  const undoWorkspaceChanges = () => {
    const api = workspaceChangesApi();
    const turnId = untrack(workspaceChanges)?.turnId;
    if (!api || !turnId) return;
    setWorkspaceChangesPath(null);
    setWorkspaceChangesDiff(null);
    runWorkspaceChange((agentId) => api.undoWorkspaceTurn({ agentId, turnId }));
  };
  const commitWorkspaceChanges = (message: string) => {
    const api = workspaceChangesApi();
    if (!api) return;
    runWorkspaceChange((agentId) => api.commitWorkspace({ agentId, message }));
  };
  const workspaceQa = createWorkspaceQaController({
    api: workspaceQaApi,
    agentId: () => props.agent?.id ?? null,
    shown: () => workspaceShown() && workspaceTabs().includes("qa"),
  });
  const agentRoleCalls = (): AgentRoleCalls | undefined => {
    if (props.server?.kind === "remote" && !serverSupportsCapability(props.server, AGENT_TOOL_POLICY_CAPABILITY))
      return undefined;
    const { agentToolPolicy, setAgentRole } = conversationRuntime(props).agent;
    if (!agentToolPolicy || !setAgentRole) return undefined;
    return {
      load: async (agentId) => (await agentToolPolicy(agentId)).role,
      set: async (agentId, role) => (await setAgentRole({ agentId, role })).role,
      editable: serverCanAdminister(props.server, AGENT_TOOL_POLICY_CAPABILITY),
    };
  };
  const workspaceDatabase = createWorkspaceDatabaseController({
    api: workspaceDatabaseApi,
    agentId: () => props.agent?.id ?? null,
    shown: () => workspaceTabShown("database"),
  });
  const workspacePublishApi = (): WorkspacePublishApi | null => {
    if (props.server?.kind === "remote" && !serverSupportsCapability(props.server, WORKSPACE_PUBLISH_CAPABILITY))
      return null;
    const agent = conversationRuntime(props).agent;
    const { workspacePublishState, setPublishTarget, publishWorkspace } = agent;
    if (!workspacePublishState || !setPublishTarget || !publishWorkspace) return null;
    return { workspacePublishState, setPublishTarget, publishWorkspace };
  };
  const workspacePublish = createWorkspacePublishController({
    api: workspacePublishApi,
    agentId: () => props.agent?.id ?? null,
    shown: () => workspaceTabShown("qa"),
    failed: (error) => actionToast.error(error instanceof Error ? error.message : String(error)),
  });
  const workspaceRuns = createWorkspaceRunsController({
    api: workspaceRunsApi,
    agentId: () => props.agent?.id ?? null,
    shown: () => workspaceShown() && workspaceTabs().includes("run"),
  });
  const qaBlocked = () => {
    const gate = workspaceQa.state()?.gate;
    return gate !== undefined && gate.total > 0 && !gate.ready;
  };
  const previewServers = createMemo(() => {
    const state = workspaceRuns.state();
    const label = (scriptId: string) => state?.scripts.find((script) => script.id === scriptId)?.label ?? scriptId;
    return (state?.runs ?? [])
      .filter((run) => run.status === "running")
      .flatMap((run) => run.ports.map((port) => ({ label: label(run.scriptId), port })));
  });
  const openPreviewPort = (port: number) => {
    showWorkspaceTab("preview");
    void openBrowserAddress(`http://localhost:${port}/`, true);
  };
  const [workspaceFiles, setWorkspaceFiles] = createSignal<{
    directory: WorkspaceDirectory | undefined;
    error: string | null;
  }>({ directory: undefined, error: null });
  const loadWorkspaceFiles = (path: string) => {
    const agentId = props.agent?.id;
    if (!agentId) return;
    void conversationRuntime(props)
      .agent.listWorkspaceDirectory({ agentId, path })
      .then(
        (directory) => {
          if (props.agent?.id === agentId) setWorkspaceFiles({ directory, error: null });
        },
        (error) => {
          if (props.agent?.id === agentId)
            setWorkspaceFiles((current) => ({
              ...current,
              error: errorMessage(error, t("conversation.panels.tryAgain")),
            }));
        },
      );
  };
  createEffect(
    () => (workspaceShown() && workspaceTabs().includes("files") ? (props.agent?.id ?? null) : null),
    (agentId) => {
      if (!agentId) return;
      setWorkspaceFiles({ directory: undefined, error: null });
      loadWorkspaceFiles(".");
    },
  );
  const workspaceRootName = () => {
    const root = workspaceFiles().directory?.root;
    if (!root) return props.agent?.name ?? null;
    return root.split(/[\\/]/u).filter(Boolean).at(-1) ?? root;
  };
  const openLocalWorkspace = () => {
    const agentId = props.agent?.id;
    if (!agentId) return;
    void conversationPort()
      .storage.openLocation({ agentId })
      .catch((error) =>
        actionToast.error(t("conversation.panels.openWorkspaceFailed"), {
          description: errorMessage(error, t("conversation.panels.tryAgain")),
        }),
      );
  };
  const openLocalEditor = () => {
    const agentId = props.agent?.id;
    if (!agentId) return;
    void conversationPort()
      .storage.openInEditor({ agentId })
      .catch((error) =>
        actionToast.error(t("conversation.workspace.openEditorFailed"), {
          description: errorMessage(error, t("conversation.panels.tryAgain")),
        }),
      );
  };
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
  const panelSubagent = createMemo(() => {
    const subagentId = panelSubagentId();
    if (!subagentId) return undefined;
    const threads = props.threads;
    const sideMessages = (threads?.side.tabs ?? []).map(
      (tab) => threads?.side.thread(tab.id)?.conversation?.messages ?? [],
    );
    const openThreadMessages = threads?.conversation?.messages ?? [];
    for (const messages of [props.messages, openThreadMessages, ...sideMessages])
      for (let index = messages.length - 1; index >= 0; index -= 1) {
        const found = messages[index]?.subagents?.find((subagent) => subagent.id === subagentId);
        if (found) return found;
      }
    return undefined;
  });
  const sidePanelMaxWidth = () => settingsPanelMaxWidth(conversationPanelElement());
  const agentFiles = (server: ServerSummary | undefined, agentId: string): AgentFilesOptions | undefined => {
    if (!storageReachable() || !serverHasStorage(server)) return undefined;
    return {
      serverId: server.id,
      calls: props.runtime?.storageCalls,
      canManage: canManageStorage(server),
      onOpenWorkspace:
        server.kind === "local"
          ? () =>
              void conversationPort()
                .storage.openLocation({ agentId })
                .catch((error) =>
                  actionToast.error(t("conversation.panels.openWorkspaceFailed"), {
                    ...{
                      description: errorMessage(error, t("conversation.panels.tryAgain")),
                    },
                    report: { operation: "turn", source: "action", cause_code: classifyFailure(error) },
                  }),
                )
          : undefined,
      onPreviewFile: (file) => void previewAttachment(file),
      onShowMessage: (messageId) => void openRoutineRunMessage(messageId),
      onOpenConversation: () => setActiveRightPanel("none"),
    };
  };
  createEffect(
    () => ({ expanded: browserExpandedOpen(), suspended: props.globalOverlayOpen || props.remoteDesktopVisible }),
    ({ expanded, suspended }) => {
      if (!expanded || suspended) return;
      const frame = conversationPanelElement()?.closest<HTMLElement>(".app-frame");
      if (!frame) return;
      const wasInert = frame.inert;
      frame.inert = true;
      return () => {
        frame.inert = wasInert;
      };
    },
  );
  createEffect(browserSidebarOpen, (open, previous) => {
    if (open && previous === false) onSettled(() => browserPreviewTrigger?.focus());
  });
  const selectedPane = () => (activeRightPanel() === "side-panel" ? null : sidePanel().selected);
  const [pageCovers, setPageCovers] = createSignal<readonly { menu: BrowserPageMenu | undefined }[]>([]);
  const coverBrowserPage: CoverBrowserPage = (menu) => {
    const entry = { menu };
    setPageCovers((entries) => [...entries, entry]);
    return () => setPageCovers((entries) => entries.filter((current) => current !== entry));
  };
  const browserServerId = () => props.server?.id ?? "";
  const pageTabs = createMemo(() => orderedBrowserTabs(browserServerId(), browserTabs()));
  const movePageTab = (tabId: string, index: number) => {
    const full = orderedBrowserTabs(browserServerId(), allBrowserTabs());
    const rest = pageTabs().filter((tab) => tab.id !== tabId);
    const without = full.filter((tab) => tab.id !== tabId);
    const next = rest[index];
    const last = rest.at(-1);
    const at = next
      ? without.findIndex((tab) => tab.id === next.id)
      : without.findIndex((tab) => tab.id === last?.id) + 1;
    moveBrowserTab(browserServerId(), full, tabId, at);
  };
  const browserPages = (browserSelected: () => boolean): SidePanelBrowsers => ({
    items: pageTabs().map((tab) => ({
      id: tab.id,
      title:
        tab.loading && !tab.title
          ? t("common.loading")
          : tab.title || browserDisplayUrl(tab.url) || t("browser.preview.pageFallback"),
      loading: tab.loading,
    })),
    selectedId: browserSelected() ? (activeBrowserTab()?.id ?? null) : null,
    onSelect: (tabId) => {
      openSidePanelPane("browser");
      if (activeBrowserTab()?.id !== tabId) activateBrowserTab(tabId);
    },
    onClose: (tabId) => {
      if (pageTabs().every((tab) => tab.id === tabId)) closeSidePanelPane("browser");
      void closeBrowserTab(tabId);
    },
    onMove: movePageTab,
  });
  const shownThread = () => (activeRightPanel() === "thread" ? shownPanelThreadId() : null);
  const busyBrowserTabIds = createMemo(
    () => new Set(props.browserControlState.sessions.flatMap((session) => (session.tabId ? [session.tabId] : []))),
  );
  const launcherShown = () =>
    activeRightPanel() === "side-panel" || (activeRightPanel() === "thread" && shownPanelThreadId() === null);
  const shownFile = () => (filePreviewOpen() ? sidePanel().file : null);
  const openRoutineThread = async (routineId: string): Promise<boolean> => {
    const opened = (await props.threads?.onOpenRoutineThread(routineId)) ?? false;
    if (opened) setActiveRightPanel("none");
    return opened;
  };
  const sidePanelResizer = (controls: string) => (
    <PanelResizer
      class="right-panel-resizer"
      label={t("conversation.sidePanel.resize")}
      controls={controls}
      direction="right"
      value={sidePanelWidth()}
      defaultValue={SIDE_PANEL_DEFAULT}
      min={SIDE_PANEL_DEFAULT}
      max={sidePanelMaxWidth}
      onResize={setSidePanelWidth}
      onResizeEnd={saveSidePanelWidth}
      onParentResize={() => setSidePanelWidth(Math.round(Math.min(sidePanelMaxWidth(), readSidePanelWidth())))}
      onReset={() => {
        resetSidePanelWidth();
        setSidePanelWidth(SIDE_PANEL_DEFAULT);
      }}
    />
  );
  const sideThreadTabs = () => props.threads?.side.tabs ?? [];
  const moveSideThread = (id: string, index: number) => props.threads?.side.onMove(id, index);
  const sideThreadIds = createMemo(() => sideThreadTabs().map((thread) => thread.id));
  const listedThreads = createMemo(() => {
    const header = props.threads?.header;
    if (!header) return [];
    return [...header.tabs.filter((thread) => thread.kind === "draft"), ...header.threads];
  });
  const sidePanelBadges = createMemo((): Partial<Record<SidePanelPane, SidePanelPaneBadge>> => {
    const waiting = listedThreads().filter((thread) => thread.status.kind === "waiting").length;
    return waiting > 0
      ? { threads: { count: waiting, label: t("conversation.threads.waitingCount", { count: waiting }) } }
      : {};
  });
  const openListedThread = (id: string) => {
    if (sideThreadIds().includes(id)) movePanelThreadToChat(id);
    else props.threads?.header.onOpen(id);
  };
  const toggleListedThreadBeside = (id: string) => {
    if (sideThreadIds().includes(id)) movePanelThreadToChat(id);
    else moveThreadToPanel(id);
  };
  const keepPaneWidth = () => {};
  const mainPanes = () => sidePanelPanes().filter((pane) => !paneSplit(pane));
  const paneWidthChange = (split: boolean) => (split ? keepPaneWidth : setSidePanelWidth);
  const paneResizer = (split: boolean, controls: string) => (split ? undefined : sidePanelResizer(controls));
  const splitsShown = () => sidePanelOpen() && sideSplits().length > 0;
  const splitColumnHeight = () => {
    const element = conversationPanelElement();
    const header = element?.querySelector(":scope > .side-panel-header")?.getBoundingClientRect().height ?? 0;
    return Math.max(0, (element?.getBoundingClientRect().height ?? 0) - header);
  };
  const splitShare = () => {
    const count = sideSplits().length;
    return sideSplitShare(count) ?? count / (count + 1);
  };
  const splitAreaHeight = () => Math.round(splitShare() * splitColumnHeight());
  const splitAreaMax = () => splitColumnHeight() - SIDE_MAIN_GROUP_MIN;
  const shareOf = (height: number, whole: number) => Math.min(0.99, Math.max(0.01, height / whole));
  const resizeSplitArea = (height: number) => {
    const column = splitColumnHeight();
    if (column > 0) setSideSplitShare(sideSplits().length, shareOf(height, column));
  };
  const lowerGroupHeight = () => Math.round((lowerSplitShare() ?? 0.5) * splitAreaHeight());
  const resizeLowerGroup = (height: number) => {
    const area = splitAreaHeight();
    if (area > 0) setLowerSplitShare(shareOf(height, area));
  };
  const saveSplitResize = (resize: (height: number) => void) => (height: number) => {
    resize(height);
    saveSideSplitLayout();
  };
  const groupMoves = (group: number, tabCount: number): SidePanelMove[] => {
    const moves: SidePanelMove[] = [];
    if (tabCount > 1 && sideSplits().length < MAX_SIDE_SPLITS) moves.push("split");
    if (group >= 0) moves.push("up");
    if (group < sideSplits().length - 1) moves.push("down");
    return moves;
  };
  const moveFromGroup = (group: number) => (pane: SidePanelPane, move: SidePanelMove) =>
    moveSidePanelPane(
      pane,
      move === "split" ? { newGroupAt: group + 1 } : { group: move === "up" ? group - 1 : group + 1 },
    );
  const mainTabCount = () => sidePanel().panes.length + sidePanel().files.length + sideThreadTabs().length;
  const closeSplitGroup = (group: number) => {
    for (const pane of [...(sideSplits()[group]?.panes ?? [])]) closeSidePanelPane(pane);
  };
  const paneWindows = (): Partial<Record<SidePanelPane, () => void>> =>
    browserCanDetach()
      ? {
          browser: () => {
            openBrowserWindow();
            closeSidePanelPane("browser");
          },
        }
      : {};
  const filesPane = (split: boolean) => (
    <Show when={filesServer()}>
      {(server) => (
        <Show when={filesSource()}>
          {(source) => (
            <Loading>
              <ChatFilesPanel
                serverId={server().id}
                source={source()}
                conversationTitle={filesTitle()}
                canManage={canManageStorage(server())}
                onClose={() => closeSidePanelPane("files")}
                onPreviewFile={(file) => void previewAttachment(file)}
                onShowMessage={showFileMessage}
                calls={props.runtime?.storageCalls}
                workspaceAgents={workspaceAgents()}
                onOpenWorkspace={openAgentWorkspace}
                resizer={paneResizer(split, "conversation-files-panel")}
              />
            </Loading>
          )}
        </Show>
      )}
    </Show>
  );
  const questionPane = (split: boolean) => (
    <Show when={props.agent}>
      {(agent) => (
        <SideQuestionPanel
          agent={agent()}
          bubbleStyle={bubbleStyle()}
          agents={props.agents}
          exchanges={sideQuestion().exchanges}
          skills={installedSkills()}
          skillsLoadFailed={installedSkillsLoadFailed()}
          mcpServers={mcpServers()}
          error={sideQuestion().error}
          draft={sideQuestion().draft}
          focusRequest={sideQuestion().focusRequest}
          onDraftChange={setSideQuestionDraft}
          onAsk={askSideQuestion}
          onClosePanel={() => closeSidePanelPane("question")}
          resizer={paneResizer(split, "side-question-panel")}
          onOpenLink={(url) => void openExternalMessageUrl(url)}
          macWindowControls={props.platform === "darwin"}
        />
      )}
    </Show>
  );
  const changesBody = () => (
    <WorkspaceChangesPane
      changes={workspaceChanges()}
      error={workspaceChangesError()}
      selectedPath={workspaceChangesPath()}
      diff={workspaceChangesDiff()}
      busy={workspaceChangesBusy()}
      onSelect={selectWorkspaceChange}
      onRefresh={loadWorkspaceChanges}
      onUndo={undoWorkspaceChanges}
      onCommit={commitWorkspaceChanges}
      autoOpen={changesAutoOpenOn()}
      onAutoOpenChange={toggleChangesAutoOpen}
      turns={changeTurns()}
      agentName={props.agent?.name}
      onSelectTurn={workspaceHistoryApi() ? chooseWorkspaceTurn : undefined}
    />
  );
  const qaBody = () => (
    <WorkspaceQaPane
      state={workspaceQa.state()}
      error={workspaceQa.error()}
      busy={workspaceQa.busy()}
      canWaive={serverCanAdminister(props.server, WORKSPACE_QA_CAPABILITY)}
      onSave={workspaceQa.save}
      onStatus={workspaceQa.status}
      onRemove={serverCanAdminister(props.server, WORKSPACE_QA_CAPABILITY) ? workspaceQa.remove : undefined}
      onRefresh={workspaceQa.refresh}
      onSendToAgent={(item) => {
        const lines = [
          t("conversation.workspaceQa.failureMessage"),
          "",
          t("conversation.workspaceQa.failureDetails", { title: item.title }),
          item.steps ? `${t("conversation.workspaceQa.steps")}: ${item.steps}` : "",
          item.expected ? `${t("conversation.workspaceQa.expected")}: ${item.expected}` : "",
          item.note ? `${t("conversation.workspaceQa.note")}: ${item.note}` : "",
        ].filter((line, index) => index === 1 || line.length > 0);
        addPageText(lines.join(`\n`));
      }}
      release={
        workspacePublishApi() ? (
          <WorkspacePublishSection
            state={workspacePublish.state()}
            busy={workspacePublish.busy()}
            canManage={serverCanAdminister(props.server, WORKSPACE_PUBLISH_CAPABILITY)}
            blocked={qaBlocked()}
            onSaveTarget={workspacePublish.saveTarget}
            onPublish={workspacePublish.publish}
          />
        ) : undefined
      }
    />
  );
  const databaseBody = () => (
    <WorkspaceDatabasePane
      state={workspaceDatabase.state()}
      selectedId={workspaceDatabase.selectedId()}
      tables={workspaceDatabase.tables()}
      result={workspaceDatabase.result()}
      error={workspaceDatabase.error()}
      busy={workspaceDatabase.busy()}
      sql={workspaceDatabase.sql()}
      confirmWrite={workspaceDatabase.confirmWrite()}
      canManage={serverCanAdminister(props.server, WORKSPACE_DATABASE_CAPABILITY)}
      onSelect={workspaceDatabase.select}
      onSqlChange={workspaceDatabase.setSql}
      onRun={workspaceDatabase.run}
      onConfirmWrite={workspaceDatabase.confirm}
      onCancelWrite={workspaceDatabase.cancelWrite}
      onOpenTable={workspaceDatabase.openTable}
      onSave={workspaceDatabase.save}
      onRemove={workspaceDatabase.remove}
      mode={workspaceDatabase.mode()}
      table={workspaceDatabase.table()}
      filter={workspaceDatabase.filter()}
      page={workspaceDatabase.page()}
      pageSize={workspaceDatabase.pageSize}
      total={workspaceDatabase.total()}
      data={workspaceDatabase.data()}
      structure={workspaceDatabase.structure()}
      onMode={workspaceDatabase.setMode}
      onFilter={workspaceDatabase.applyFilter}
      onPage={workspaceDatabase.goToPage}
    />
  );
  const runBody = () => (
    <WorkspaceRunsPane
      state={workspaceRuns.state()}
      error={workspaceRuns.error()}
      selectedRunId={workspaceRuns.selectedRunId()}
      log={workspaceRuns.log()}
      busy={workspaceRuns.busy()}
      canRun={serverCanAdminister(props.server, WORKSPACE_RUNS_CAPABILITY)}
      onRefresh={workspaceRuns.refresh}
      onStart={workspaceRuns.start}
      onStop={workspaceRuns.stop}
      onSelect={workspaceRuns.select}
      onPreview={workspaceTabs().includes("preview") ? openPreviewPort : undefined}
    />
  );
  const filesBody = () => (
    <WorkspaceFilesTab
      directory={workspaceFiles().directory}
      error={workspaceFiles().error}
      onOpen={(entry) => {
        const agentId = props.agent?.id;
        if (!agentId) return;
        if (entry.kind === "directory") loadWorkspaceFiles(entry.path);
        else openWorkspaceFile(entry.path, undefined, agentId, "tab");
      }}
      onUp={loadWorkspaceFiles}
      onRefresh={() => loadWorkspaceFiles(untrack(workspaceFiles).directory?.path ?? ".")}
    />
  );
  const previewBody = () => (
    <WorkspacePreviewTab
      servers={previewServers()}
      hasPage={browserTabs().length > 0}
      comment={elementCommentControl()}
      comments={elementComment.sent()}
      onOpenServer={openPreviewPort}
      onShowHere={paneShown("browser") ? () => closeSidePanelPane("browser") : undefined}
      browser={(width) => (
        <Show
          when={browserTabs().length > 0}
          fallback={
            <div class="workspace-preview-empty">
              <p>{t("conversation.workspacePreview.empty")}</p>
            </div>
          }
        >
          <BrowserFullViewAdapter
            pane={{
              open: browserSidebarOpen() && !browserExpandedOpen(),
              coveringMenus: pageCovers().map((entry) => entry.menu),
            }}
            previewWidth={width}
          />
        </Show>
      )}
    />
  );
  const workspaceTabInfo = createMemo((): WorkspacePanelTabInfo[] =>
    workspaceTabs().map((id) => {
      if (id === "changes") return { id, count: workspaceChanges()?.files.length ?? 0 };
      if (id === "run")
        return { id, live: workspaceRuns.state()?.runs.some((run) => run.status === "running") ?? false };
      if (id === "qa") {
        const gate = workspaceQa.state()?.gate;
        return { id, count: gate ? gate.failed + gate.untested : 0, tone: gate?.failed ? "danger" : "neutral" };
      }
      return { id };
    }),
  );
  const workspaceBody = () => {
    const tab = workspaceTab();
    const shown = workspaceTabs().includes(tab) ? tab : workspaceTabs()[0];
    if (shown === "files") return filesBody();
    if (shown === "changes") return changesBody();
    if (shown === "run") return runBody();
    if (shown === "preview") return previewBody();
    if (shown === "qa") return qaBody();
    if (shown === "database") return databaseBody();
    return null;
  };
  const workspacePane = (split: boolean) => (
    <Show when={workspaceTabs().length > 0}>
      <WorkspacePanel
        tabs={workspaceTabInfo()}
        tab={workspaceTab()}
        folderName={workspaceRootName()}
        path={workspaceFiles().directory?.root ?? null}
        changeCount={workspaceChanges()?.files.length ?? 0}
        resizer={paneResizer(split, "workspace-panel")}
        onTab={setWorkspaceTab}
        onOpenFolder={props.server?.kind === "local" && props.agent ? () => openLocalWorkspace() : undefined}
        onOpenEditor={
          props.server?.kind === "local" && props.agent && !props.runtime ? () => openLocalEditor() : undefined
        }
      >
        {workspaceBody()}
      </WorkspacePanel>
    </Show>
  );
  const threadsPane = (split: boolean) => (
    <Show when={sidePanelPanes().includes("threads")}>
      <ThreadsPane
        threads={listedThreads()}
        activeId={props.threads?.header.activeId ?? ""}
        besideIds={sideThreadIds()}
        canStartNew={props.threads?.header.canStartNew ?? false}
        resizer={paneResizer(split, "threads-panel")}
        onOpen={openListedThread}
        onToggleBeside={toggleListedThreadBeside}
        onNew={startNewThread}
      />
    </Show>
  );
  const subagentPane = (split: boolean) => (
    <SubagentPanel
      subagent={panelSubagent()}
      agentName={props.agent?.name ?? ""}
      onClosePanel={() => closeSidePanelPane("subagent")}
      resizer={paneResizer(split, "subagent-panel")}
    />
  );
  const shownPages = (browserSelected: () => boolean) => (pageTabsShown() ? browserPages(browserSelected) : undefined);
  const pageTabsChoice = {
    get shown() {
      return pageTabsShown();
    },
    onChange: showPageTabs,
  };
  const browserPane = (split: boolean) => (
    <BrowserPreviewSidebar
      tabs={browserTabs()}
      busyTabIds={busyBrowserTabIds()}
      hidden={browserExpandedOpen()}
      suspended={props.browserVisibilitySuspended || props.globalOverlayOpen || props.remoteDesktopVisible}
      contextKey={`${props.server?.id ?? "local"}:${props.agent?.id ?? ""}`}
      maxWidth={sidePanelMaxWidth}
      onWidthChange={paneWidthChange(split)}
      capturePreview={props.runtime?.browser.capturePreview}
      onOpenTab={(tabId, trigger) => {
        browserPreviewTrigger = trigger;
        if (activeBrowserTab()?.id !== tabId) activateBrowserTab(tabId);
        setActiveRightPanel("browser-expanded");
      }}
      onCloseTab={(tabId) => void closeBrowserTab(tabId)}
      onNewTab={() => void openBrowserAddress(BROWSER_NEW_TAB_URL, true)}
      pageShown={pageTabsShown() && browserTabs().length > 0 && !browserWindowShown()}
    >
      <BrowserFullViewAdapter
        pane={{
          open: browserSidebarOpen() && !browserExpandedOpen(),
          coveringMenus: pageCovers().map((entry) => entry.menu),
        }}
      />
    </BrowserPreviewSidebar>
  );
  const settingsPane = (split: boolean) => (
    <>
      {channel ? (
        <channel.SettingsPane
          maxWidth={sidePanelMaxWidth}
          onWidthChange={paneWidthChange(split)}
          onClose={() => closeSidePanelPane("settings")}
        />
      ) : null}
      <Show when={props.agent}>
        {(agent) => (
          <Loading>
            <AgentSettingsPanel
              remoteClient={Boolean(props.runtime)}
              localHost={props.server?.kind === "local"}
              routineRunPlace={
                props.server?.kind === "remote" && serverSupportsCapability(props.server, "routine-run-place-v1")
              }
              routinesOnce={
                props.server?.kind === "remote" && serverSupportsCapability(props.server, "routines-once-v1")
              }
              routineResultsServerId={routineResultsServerId()}
              routineRunCommand={routineRunCommand()}
              folders={folderCalls()}
              instructionsFile={instructionsCalls()}
              sessionSettingsEditable={serverCanAdminister(props.server, "agent-session-settings-v1")}
              adminCalls={props.runtime?.admin}
              skillCatalog={props.runtime?.skillCatalog}
              skillsMarketplaceOpen={props.skillsMarketplaceOpen}
              workspaceCovered={props.workspaceCovered}
              onAddFromMarketplace={
                serverCanAdminister(props.server, "skills-admin-v1") ? props.onOpenMarketplace : undefined
              }
              skillsMode={agentSkillsMode(props.server, props.runtime)}
              skillsServerId={props.server?.id}
              previewWorkspaceFile={(path) =>
                conversationRuntime(props).agent.previewWorkspaceFile({ agentId: agent().id, path, exactPath: true })
              }
              tablesVisible={
                (!props.runtime || props.runtime.admin !== undefined) &&
                serverCanAdminister(props.server, "shared-tables-v1")
              }
              autoApprove={props.agentAutoApproves}
              onUpdatePermissions={props.onUpdateAgentPermissions}
              computerUseEditable={props.server?.kind === "local" || props.remoteComputerUseLoaded === true}
              automationEditable={
                props.server?.kind === "local" ||
                (serverCanAdminister(props.server, "agent-host-settings-v1") && agent().allowAutomation !== undefined)
              }
              busyMessageModeEditable={props.server?.kind === "local" || props.remoteBusyMessageModeLoaded === true}
              busyMessageDefaultIsHost={props.server?.kind === "remote"}
              newChatEditable={props.server?.kind === "local" || props.remoteNewChatLoaded === true}
              quickAcknowledgementEditable={props.server?.kind === "local" || props.remotePlanCardLoaded === true}
              builtinMemoryEditable={props.server?.kind === "local" || props.remoteBuiltinMemoryLoaded === true}
              fastMode={fastMode()}
              ultrafast={ultrafast()}
              onFastModeChange={fastModeChange()}
              backupModelsEditable={props.server?.kind === "local" || props.remoteBackupModelsLoaded === true}
              usageLimited={props.usageLimited}
              providerFailed={props.providerFailed}
              defaultBusyMessageMode={props.defaultBusyMessageMode}
              agentDefaults={localAgentDefaults()}
              memoryLimit={agentMemoryLimit()}
              agents={props.agents}
              roleCalls={agentRoleCalls()}
              onStartNewChat={props.onClearAgentContext}
              onDeleteHistory={props.onDeleteAgentHistory}
              onDeleteAgent={props.onDeleteAgent}
              onCreateSkill={
                serverCanAdminister(props.server, "skills-admin-v1") &&
                agentReady() &&
                !controller.submitting() &&
                controller.voicePhase() === "idle" &&
                !controller.editingDeliveryId()
                  ? () => {
                      if (!props.agent || !props.server) return;
                      controller.startSkillCreation({ serverId: props.server.id, agentId: props.agent.id });
                      setActiveRightPanel("none");
                    }
                  : undefined
              }
              onTrySkill={
                serverCanAdminister(props.server, "skills-admin-v1") &&
                agentReady() &&
                !controller.submitting() &&
                controller.voicePhase() === "idle" &&
                !controller.editingDeliveryId()
                  ? (skill) => {
                      if (!props.agent || !props.server) return;
                      controller.appendSkillExample({ serverId: props.server.id, agentId: props.agent.id }, skill);
                      setActiveRightPanel("none");
                    }
                  : undefined
              }
              onOpenUsage={panelProps.onOpenUsage}
              onOpenApps={serverCanManageMcp(props.server) ? props.onOpenMarketplace : undefined}
              onPublish={canPublish() ? () => publishAgent.open(agent().id) : undefined}
              agent={agent()}
              runtimeSettings={{
                provider: settingsProvider(),
                model: settingsModel(),
                reasoningEffort: settingsReasoning(),
              }}
              agentStatus={props.agentStatus}
              providerRuntimeStatuses={props.providerRuntimeStatuses}
              customProviders={props.customProviders}
              customAgents={props.customAgents}
              onDownloadProvider={props.onDownloadProvider}
              onCancelProviderDownload={props.onCancelProviderDownload}
              onConnectProvider={props.onConnectProvider}
              canConnectProvider={props.canConnectProvider}
              onManageProviders={props.onManageProviders}
              browserProfileCalls={
                serverCanAdminister(props.server, BROWSER_PROFILES_CAPABILITY) ? browserProfileCalls() : undefined
              }
              onManageBrowserProfiles={props.onManageBrowserProfiles}
              notificationLevelCalls={notificationLevelCalls()}
              serverNotificationLevel={props.server?.notificationLevel}
              onOpenNotificationSettings={
                props.onOpenNotificationSettings && props.server ? openNotificationSettings : undefined
              }
              modelOptions={props.modelOptions}
              working={agentActivity() === "Working"}
              maxWidth={sidePanelMaxWidth}
              onClose={() => closeSidePanelPane("settings")}
              onWidthChange={paneWidthChange(split)}
              onUpdateAgent={props.onUpdateAgent}
              onUpdateRuntimeSettings={updateRuntimeSettings}
              onSetAgentAvatar={props.onSetAgentAvatar}
              skillSelectionRequest={skillSettingsRequest()?.agentId === agent().id ? skillSettingsRequest() : null}
              onSkillsClosed={() => clearSkillSettingsRequest(agent().id)}
              instructionsRequest={
                instructionsSettingsRequest()?.agentId === agent().id ? instructionsSettingsRequest() : null
              }
              settingReveal={agentSettingRowRequest()?.agentId === agent().id ? agentSettingRowRequest() : null}
              onSettingRevealHandled={handleAgentSettingRowRequest}
              routineSelectionRequest={
                routineSettingsRequest()?.agentId === agent().id ? routineSettingsRequest() : null
              }
              onRoutineSelectionRequestHandled={handleRoutineSettingsRequest}
              onOpenRoutineRun={props.onOpenSearchMessage ? openRoutineRunMessage : undefined}
              onOpenRoutineThread={props.threads ? openRoutineThread : undefined}
              files={agentFiles(props.server, agent().id)}
              eventRoutines={desktopChatEventRoutinesApi(props.server, props.runtime)}
              routines={props.runtime?.routines}
              memoriesApi={props.runtime?.agentMemories}
            />
          </Loading>
        )}
      </Show>
    </>
  );
  const splitPane = (pane: SidePanelPane) => {
    if (pane === "files") return filesPane(true);
    if (pane === "question") return questionPane(true);
    if (pane === "threads") return threadsPane(true);
    if (pane === "workspace") return workspacePane(true);
    if (pane === "subagent") return subagentPane(true);
    if (pane === "settings") return settingsPane(true);
    return <Show when={browserSidebarOpen()}>{browserPane(true)}</Show>;
  };
  return (
    <>
      <HostFolderPicker request={folderPick()} browse={browsePickFolders} onDone={finishFolderPick} />
      <Show when={sidePanelOpen()}>
        <BrowserPageCover value={coverBrowserPage}>
          <SidePanelHeader
            panes={sidePanel().panes}
            selected={selectedPane()}
            available={mainPanes()}
            badges={sidePanelBadges()}
            maximized={sidePanel().maximized}
            settingsLabel={channel ? t("channel.settings.title") : undefined}
            onSelect={openSidePanelPane}
            onClose={closeSidePanelPane}
            threads={{
              items: sideThreadTabs(),
              selectedId: shownThread(),
              onSelect: openPanelThread,
              onClose: closePanelThread,
              onMove: moveSideThread,
              onToChat: movePanelThreadToChat,
              onArchive: props.threads?.header.onArchive,
              onDelete: props.threads?.header.onDelete,
            }}
            files={{
              items: sidePanel().files,
              selectedKey: shownFile(),
              onSelect: openSidePanelFile,
              onClose: closeSidePanelFile,
              onMove: moveSidePanelFile,
            }}
            browsers={shownPages(() => selectedPane() === "browser")}
            pageTabs={pageTabsChoice}
            onToggleMaximized={() => setSidePanelMaximized(!sidePanel().maximized)}
            onCollapse={toggleSidePanel}
            outerToggle={sidePanelToggle() !== undefined}
            moves={groupMoves(-1, mainTabCount())}
            onMove={moveFromGroup(-1)}
            windows={paneWindows()}
            onNewBrowserTab={() => {
              openSidePanelPane("browser");
              void openBrowserAddress(BROWSER_NEW_TAB_URL, true);
            }}
          />
        </BrowserPageCover>
      </Show>

      <Show when={sidePanelToggle()}>
        {(toggle) => (
          <div class="side-panel-toggle-slot no-drag">
            <SidePanelToggle {...toggle()} />
          </div>
        )}
      </Show>

      <Show when={launcherShown()}>
        <aside
          id="side-panel-launcher"
          class="browser-panel side-panel-empty"
          aria-label={t("conversation.sidePanel.label")}
        >
          {sidePanelResizer("side-panel-launcher")}
          <SidePanelLauncher
            available={mainPanes()}
            badges={sidePanelBadges()}
            settingsLabel={channel ? t("channel.settings.title") : undefined}
            onOpen={openSidePanelPane}
          />
        </aside>
      </Show>

      <Show when={filePreviewOpen() && sidebarFilePreview()}>
        {(file) => {
          const attached = () => {
            const source = file().source;
            return source.kind === "attachment" ? source.attachment : null;
          };
          return (
            <Loading>
              <FilePreviewPanel
                allowExternalOpen={!props.runtime}
                macWindowControls={props.platform === "darwin"}
                preview={file().preview}
                directory={file().directory ?? null}
                agents={props.agents}
                maxWidth={sidePanelMaxWidth}
                onWidthChange={setSidePanelWidth}
                onOpenLink={(url) => void openExternalMessageUrl(url)}
                onOpenSharedFile={(path) => openSharedFile(path, "here")}
                onOpenWorkspaceFile={previewWorkspaceAgentId() ? openWorkspaceFolderEntry : undefined}
                onOpenWorkspaceFolder={openWorkspaceFolder}
                onBack={sidebarFileBack() === null ? undefined : openSidebarFileBack}
                sourceUrl={openedAttachmentUrl(attached()?.previewUrl)}
                pageUrl={htmlAttachmentPageUrl(attached()) ?? file().preview?.pageUrl}
                pageHtml={props.runtime?.visualPage ? htmlFilePageHtml(attached(), file().preview) : undefined}
                fileKey={previewFileKey()}
                selectionQuoteId={previewQuoteId()}
                onPageQuote={(text) => {
                  const quoteId = previewQuoteId();
                  if (quoteId) quoteSelection(quoteId, text);
                }}
                onPageContext={(text) => {
                  const id = attached()?.id;
                  if (id) setPreviewPageContext(id, text);
                }}
                onPageMessage={addPreviewPageText}
                isPageAppShortcut={isChatVisualAppShortcut}
                quoteShortcut={deviceQuoteShortcut(props.platform)}
                onOpenExternally={openSidebarFileExternally}
                onDownload={downloadSidebarFile}
                onReveal={props.runtime ? undefined : revealSidebarFile}
                onClose={closeShownSidePanelFile}
              />
            </Loading>
          );
        }}
      </Show>

      <Show when={activeRightPanel() === "files"}>{filesPane(false)}</Show>

      <Show when={activeRightPanel() === "question"}>{questionPane(false)}</Show>

      <Show when={voicePill()} keyed>
        {(shown) => (
          <VoiceConversationPane
            open={!voicePillClosing()}
            onClosed={() => {
              if (voicePill() !== shown) return;
              setVoicePill(null);
              setVoicePillClosing(false);
            }}
          />
        )}
      </Show>

      <Show when={shownThread()} keyed>
        {(threadId) => <ConversationSideThread threadId={threadId} resizer={sidePanelResizer("side-thread-panel")} />}
      </Show>

      <Show when={activeRightPanel() === "threads"}>{threadsPane(false)}</Show>

      <Show when={activeRightPanel() === "workspace"}>{workspacePane(false)}</Show>

      <Show when={activeRightPanel() === "subagent"}>{subagentPane(false)}</Show>

      <Show
        when={
          (activeRightPanel() === "browser" && browserSidebarOpen()) || (browserExpandedOpen() && !paneSplit("browser"))
        }
      >
        {browserPane(false)}
      </Show>

      <Show when={browserSidebarOpen() || browserExpandedOpen()}>
        <Portal>
          <div class="ui-dialog-overlay browser-expanded-backdrop" hidden={!browserExpandedOpen()} aria-hidden="true" />
          <BrowserFullViewAdapter />
        </Portal>
      </Show>

      <Show when={browserWindowShown()}>
        <BrowserWindowBridge />
      </Show>

      <Show when={activeRightPanel() === "settings"}>{settingsPane(false)}</Show>

      <Show when={splitsShown()}>
        <BrowserPageCover value={coverBrowserPage}>
          <section id="side-splits" class="side-splits" data-side-split aria-label={t("conversation.sidePanel.groups")}>
            <PanelResizer
              class="side-splits-resizer"
              label={t("conversation.sidePanel.resizeGroups")}
              controls="side-splits"
              direction="bottom"
              value={splitAreaHeight()}
              defaultValue={splitAreaHeight()}
              min={SIDE_SPLIT_MIN * sideSplits().length}
              max={splitAreaMax}
              onResize={resizeSplitArea}
              onResizeEnd={saveSplitResize(resizeSplitArea)}
              onReset={() => {
                setSideSplitShare(sideSplits().length, null);
                saveSideSplitLayout();
              }}
            />
            <For each={sideSplits()} keyed={false}>
              {(group, index) => (
                <div class="side-split" id={`side-split-${index + 2}`}>
                  <Show when={index === 1}>
                    <PanelResizer
                      class="side-splits-resizer"
                      label={t("conversation.sidePanel.resizeGroup", { number: index + 2 })}
                      controls={`side-split-${index + 2}`}
                      direction="bottom"
                      value={lowerGroupHeight()}
                      defaultValue={Math.round(splitAreaHeight() / 2)}
                      min={SIDE_SPLIT_MIN}
                      max={() => splitAreaHeight() - SIDE_SPLIT_MIN}
                      onResize={resizeLowerGroup}
                      onResizeEnd={saveSplitResize(resizeLowerGroup)}
                      onReset={() => {
                        setLowerSplitShare(null);
                        saveSideSplitLayout();
                      }}
                    />
                  </Show>
                  <SidePanelHeader
                    split
                    label={t("conversation.sidePanel.group", { number: index + 2 })}
                    panes={group().panes}
                    selected={group().selected}
                    available={sidePanelPanes()}
                    badges={sidePanelBadges()}
                    maximized={false}
                    settingsLabel={channel ? t("channel.settings.title") : undefined}
                    onSelect={(pane) =>
                      group().panes.includes(pane) ? openSidePanelPane(pane) : moveSidePanelPane(pane, { group: index })
                    }
                    onClose={closeSidePanelPane}
                    onToggleMaximized={keepPaneWidth}
                    onCollapse={() => closeSplitGroup(index)}
                    moves={groupMoves(index, group().panes.length)}
                    onMove={moveFromGroup(index)}
                    windows={paneWindows()}
                    onCloseGroup={() => closeSplitGroup(index)}
                    browsers={shownPages(() => group().selected === "browser")}
                    pageTabs={pageTabsChoice}
                  />
                  <div class="side-split-body">
                    <Show when={group().selected} keyed>
                      {(pane) => splitPane(pane)}
                    </Show>
                  </div>
                </div>
              )}
            </For>
          </section>
        </BrowserPageCover>
      </Show>

      {publishAgent.dialog()}
      <Show when={messageLinkRelay()} keyed>
        {(relay) => (
          <McpSignInRelayDialog
            name={relay.page.authorizeHost}
            hostName={props.server?.name ?? ""}
            page={relay.page}
            onOpen={openMessageLinkRelay}
            onPaste={pasteMessageLinkRelay}
            onCancel={cancelMessageLinkRelay}
          />
        )}
      </Show>
    </>
  );
}

const AgentSettingsPanel = lazy(loadAgentSettingsPanel);
const BrowserFullViewAdapter = lazy(() => import("./BrowserFullViewAdapter"));
const BrowserWindowBridge = lazy(() => import("./BrowserWindowBridge"));
const FilePreviewPanel = lazy(() => import("./FilePreviewPanel"));
const ChatFilesPanel = lazy(() => import("../files/ChatFilesPanel"));

const BrowserPreviewSidebar = lazy(() => import("./BrowserPreviewSidebar"));
