import { BROWSER_ELEMENT_PICK_IMAGE_LIMIT } from "../ipc-browser-element-pick";
import {
  type AdminDecoder,
  adminRoute,
  empty,
  fields,
  identifier,
  nullable,
  type OptionalRouteCodec,
  oneOf,
  string,
} from "./admin-wire";

export const BROWSER_ELEMENT_PICK_CAPABILITY = "browser-element-pick-v1";
export const BROWSER_ELEMENT_PICK_ROUTES = {
  start: "/v1/browser/element-pick/start",
  result: "/v1/browser/element-pick/result",
  cancel: "/v1/browser/element-pick/cancel",
} as const;

const size: AdminDecoder = (value) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100_000)
    throw new Error("Invalid element pick size.");
  return value;
};

const pick = fields({
  url: string(2_000),
  selector: string(500),
  tag: string(40),
  text: string(300),
  viewportWidth: size,
  viewportHeight: size,
  image: nullable(string(BROWSER_ELEMENT_PICK_IMAGE_LIMIT)),
});

const result: AdminDecoder = (value) => fields({ state: oneOf("pending", "cancelled", "done") }, { pick })(value);

const tab = fields({ tabId: identifier });

export const BROWSER_ELEMENT_PICK_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [BROWSER_ELEMENT_PICK_ROUTES.start, adminRoute(tab, empty)],
  [BROWSER_ELEMENT_PICK_ROUTES.result, adminRoute(tab, result)],
  [BROWSER_ELEMENT_PICK_ROUTES.cancel, adminRoute(tab, empty)],
]);
