import type { BrowserElementPick, BrowserElementPickState } from "@mesthibot/contracts/ipc";
import { isDynamicRecord, isString } from "@mesthibot/contracts/runtime-values";

export const ELEMENT_PICK_WORLD = 7_311;
export const ELEMENT_PICK_IMAGE_WIDTH = 1_200;
const ELEMENT_PICK_PADDING = 8;
const TEXT_LIMIT = 300;
const SELECTOR_LIMIT = 500;

export const ELEMENT_PICK_START_SCRIPT = `(() => {
  const previous = globalThis.__mesthibotPick;
  if (previous && previous.cleanup) previous.cleanup();
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #4f7cff;background:rgba(79,124,255,0.12);border-radius:3px;display:none;transition:all 60ms ease-out";
  document.documentElement.appendChild(box);
  const state = { state: "pending" };
  const part = (element) => {
    const tag = element.tagName.toLowerCase();
    const classes = [...element.classList].filter((name) => /^[A-Za-z][\\w-]{0,40}$/.test(name)).slice(0, 2);
    let index = 1;
    for (let sibling = element.previousElementSibling; sibling; sibling = sibling.previousElementSibling)
      if (sibling.tagName === element.tagName) index += 1;
    return tag + classes.map((name) => "." + CSS.escape(name)).join("") + ":nth-of-type(" + index + ")";
  };
  const selectorFor = (element) => {
    if (element.id && document.querySelectorAll("#" + CSS.escape(element.id)).length === 1) return "#" + CSS.escape(element.id);
    const parts = [];
    for (let current = element; current && current !== document.documentElement && parts.length < 6; current = current.parentElement) {
      if (current.id && document.querySelectorAll("#" + CSS.escape(current.id)).length === 1) {
        parts.unshift("#" + CSS.escape(current.id));
        break;
      }
      parts.unshift(part(current));
    }
    return parts.join(" > ");
  };
  const swallow = (event) => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const move = (event) => {
    const element = event.target;
    if (!(element instanceof Element)) return;
    const rect = element.getBoundingClientRect();
    box.style.display = "block";
    box.style.left = rect.left + "px";
    box.style.top = rect.top + "px";
    box.style.width = rect.width + "px";
    box.style.height = rect.height + "px";
  };
  const click = (event) => {
    swallow(event);
    const element = event.target;
    if (!(element instanceof Element)) return;
    const rect = element.getBoundingClientRect();
    state.pick = {
      url: location.href,
      selector: selectorFor(element),
      tag: element.tagName.toLowerCase(),
      text: (element.innerText || element.textContent || "").replace(/\\s+/g, " ").trim().slice(0, ${TEXT_LIMIT}),
      rect: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
      viewportWidth: innerWidth,
      viewportHeight: innerHeight,
    };
    state.state = "done";
    cleanup();
  };
  const key = (event) => {
    if (event.key !== "Escape") return;
    swallow(event);
    state.state = "cancelled";
    cleanup();
  };
  const listeners = [["mousemove", move], ["click", click], ["mousedown", swallow], ["mouseup", swallow], ["pointerdown", swallow], ["pointerup", swallow], ["auxclick", swallow], ["keydown", key]];
  function cleanup() {
    for (const [name, listener] of listeners) removeEventListener(name, listener, true);
    box.remove();
  }
  state.cleanup = cleanup;
  for (const [name, listener] of listeners) addEventListener(name, listener, true);
  globalThis.__mesthibotPick = state;
  return true;
})()`;

export const ELEMENT_PICK_RESULT_SCRIPT = `(() => {
  const state = globalThis.__mesthibotPick;
  if (!state) return null;
  if (state.state === "pending") return { state: "pending" };
  globalThis.__mesthibotPick = undefined;
  return { state: state.state, pick: state.pick ?? null };
})()`;

export const ELEMENT_PICK_CANCEL_SCRIPT = `(() => {
  const state = globalThis.__mesthibotPick;
  if (state && state.cleanup) state.cleanup();
  globalThis.__mesthibotPick = undefined;
  return true;
})()`;

export interface ElementPickRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ElementPickRaw {
  state: "pending" | "done" | "cancelled";
  pick: (Omit<BrowserElementPick, "image"> & { rect: ElementPickRect }) | null;
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function parseElementPickRaw(value: unknown): ElementPickRaw | null {
  if (!isDynamicRecord(value)) return null;
  if (value.state === "pending") return { state: "pending", pick: null };
  if (value.state === "cancelled" || !isDynamicRecord(value.pick)) return { state: "cancelled", pick: null };
  const pick = value.pick;
  const rect = isDynamicRecord(pick.rect) ? pick.rect : null;
  const x = finite(rect?.x);
  const y = finite(rect?.y);
  const width = finite(rect?.width);
  const height = finite(rect?.height);
  const viewportWidth = finite(pick.viewportWidth);
  const viewportHeight = finite(pick.viewportHeight);
  if (
    !isString(pick.url) ||
    !isString(pick.selector) ||
    !isString(pick.tag) ||
    !isString(pick.text) ||
    x === null ||
    y === null ||
    width === null ||
    height === null ||
    viewportWidth === null ||
    viewportHeight === null
  )
    return { state: "cancelled", pick: null };
  return {
    state: "done",
    pick: {
      url: pick.url.slice(0, 2_000),
      selector: pick.selector.slice(0, SELECTOR_LIMIT),
      tag: pick.tag.slice(0, 40),
      text: pick.text.slice(0, TEXT_LIMIT),
      viewportWidth: Math.round(viewportWidth),
      viewportHeight: Math.round(viewportHeight),
      rect: { x, y, width, height },
    },
  };
}

export function elementPickClip(rect: ElementPickRect, viewportWidth: number, viewportHeight: number) {
  const left = Math.max(0, Math.floor(rect.x - ELEMENT_PICK_PADDING));
  const top = Math.max(0, Math.floor(rect.y - ELEMENT_PICK_PADDING));
  const right = Math.min(viewportWidth, Math.ceil(rect.x + rect.width + ELEMENT_PICK_PADDING));
  const bottom = Math.min(viewportHeight, Math.ceil(rect.y + rect.height + ELEMENT_PICK_PADDING));
  if (right - left < 2 || bottom - top < 2) return null;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function elementPickState(raw: ElementPickRaw | null, image: string | null): BrowserElementPickState {
  if (!raw || raw.state === "cancelled" || !raw.pick)
    return { state: raw?.state === "pending" ? "pending" : "cancelled" };
  if (raw.state === "pending") return { state: "pending" };
  const { url, selector, tag, text, viewportWidth, viewportHeight } = raw.pick;
  return { state: "done", pick: { url, selector, tag, text, viewportWidth, viewportHeight, image } };
}
