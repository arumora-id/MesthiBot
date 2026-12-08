import { isBoundedString } from "./ipc-bounded-values";
import { isDynamicRecord } from "./runtime-values";

export interface BrowserElementPick {
  url: string;
  selector: string;
  tag: string;
  text: string;
  viewportWidth: number;
  viewportHeight: number;
  image: string | null;
}

export type BrowserElementPickState =
  | { state: "pending" }
  | { state: "cancelled" }
  | { state: "done"; pick: BrowserElementPick };

export const BROWSER_ELEMENT_PICK_IMAGE_LIMIT = 3_000_000;

export function decodeBrowserElementPickState(value: unknown): BrowserElementPickState {
  if (!isDynamicRecord(value)) throw new Error("Invalid element pick response.");
  if (value.state === "pending" || value.state === "cancelled") return { state: value.state };
  const pick = value.pick;
  if (
    value.state !== "done" ||
    !isDynamicRecord(pick) ||
    !isBoundedString(pick.url, 2_000) ||
    !isBoundedString(pick.selector, 500) ||
    !isBoundedString(pick.tag, 40) ||
    !isBoundedString(pick.text, 300) ||
    typeof pick.viewportWidth !== "number" ||
    typeof pick.viewportHeight !== "number" ||
    !(pick.image === null || isBoundedString(pick.image, BROWSER_ELEMENT_PICK_IMAGE_LIMIT))
  )
    throw new Error("Invalid element pick response.");
  return {
    state: "done",
    pick: {
      url: pick.url,
      selector: pick.selector,
      tag: pick.tag,
      text: pick.text,
      viewportWidth: pick.viewportWidth,
      viewportHeight: pick.viewportHeight,
      image: pick.image,
    },
  };
}
