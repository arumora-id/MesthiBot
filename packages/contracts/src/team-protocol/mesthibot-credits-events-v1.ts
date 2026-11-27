import { isDynamicRecord } from "../runtime-values";

export const MESTHIBOT_CREDITS_EVENTS_CAPABILITY = "mesthibot-credits-events-v1";

export type MesthiBotCreditsEvent = { type: "mesthibot-credits-changed" };

export function mesthiBotCreditsEvent(value: unknown): MesthiBotCreditsEvent | null {
  if (!isDynamicRecord(value) || value.type !== "mesthibot-credits-changed") return null;
  return { type: "mesthibot-credits-changed" };
}
