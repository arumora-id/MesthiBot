import type { AttachmentSummary, FilePreview, MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";
import type { AttachmentMediaSource } from "@mesthibot/ui/features/conversation/AttachmentCards";
import type { ChannelMemoriesApi } from "../conversation/memories-port";
import type { EventRoutinesApi } from "../conversation/routine-webhooks-api";
import type { ChannelRoutinesApi } from "../conversation/routines-port";
import type { ChannelFoldersApi } from "./channel-folders-port";

export interface ChannelsPort {
  agent: Pick<
    MesthiBotDesktopApi["agent"],
    | "channelCommand"
    | "chooseAttachments"
    | "listChannels"
    | "openAttachment"
    | "readChannel"
    | "respondToApproval"
    | "respondToBrowserSecret"
    | "respondToBrowserTakeover"
    | "respondToPrompt"
  > &
    ChannelMemoriesApi &
    ChannelRoutinesApi &
    Partial<Pick<MesthiBotDesktopApi["agent"], "discardDraftAttachment" | "downloadAttachments">> &
    Partial<Pick<MesthiBotDesktopApi["agent"], "deleteChannelMessage">> &
    Partial<Pick<MesthiBotDesktopApi["agent"], "setChannelImage">> &
    Partial<
      Pick<
        MesthiBotDesktopApi["agent"],
        "readMediaApproval" | "respondToMediaApproval" | "respondToCreditsHold" | "setCreditsAskMuted"
      >
    > &
    Partial<ChannelFoldersApi & Pick<MesthiBotDesktopApi["agent"], "chooseChannelFolder">> &
    Partial<
      Pick<
        MesthiBotDesktopApi["agent"],
        "clearChannelContext" | "compactChannelContext" | "channelCompactAvailability" | "deleteChannelHistory"
      >
    >;
  eventRoutines?: EventRoutinesApi | undefined;
  browser: Pick<MesthiBotDesktopApi["browser"], "capturePreview">;
  openUrl: MesthiBotDesktopApi["openUrl"];
  fileActions: "native" | "browser";
  previewAttachment?: (attachment: AttachmentSummary) => Promise<FilePreview>;
  attachmentMedia?: AttachmentMediaSource;
  visualPage?: (attachment: AttachmentSummary) => Promise<string>;
  importAttachments?: (files: File[]) => Promise<AttachmentSummary[]>;
  onAttachmentImport?: MesthiBotDesktopApi["agent"]["onAttachmentImport"];
}

export function channelsPort(): ChannelsPort {
  const api = window.mesthibot;
  return {
    agent: api.agent,
    browser: api.browser,
    openUrl: (url) => api.openUrl(url),
    fileActions: "native",
    onAttachmentImport: (listener) => api.agent.onAttachmentImport(listener),
  };
}
