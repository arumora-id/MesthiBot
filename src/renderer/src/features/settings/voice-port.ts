import type { MesthiBotDesktopApi } from "@mesthibot/contracts/ipc";

export interface VoicePort {
  voice: MesthiBotDesktopApi["voice"];
}

export function voicePort(): VoicePort {
  return window.mesthibot;
}
