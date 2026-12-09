import {
  type AdminDecoder,
  adminRoute,
  fields,
  identifier,
  list,
  nullable,
  type OptionalRouteCodec,
  oneOf,
  string,
} from "./admin-wire";

export const WORKSPACE_PUBLISH_CAPABILITY = "workspace-publish-v1";

export const WORKSPACE_PUBLISH_ROUTES = {
  state: "/v1/workspace-publish/state",
  target: "/v1/workspace-publish/target",
  publish: "/v1/workspace-publish/publish",
} as const;

const files: AdminDecoder = (value) => {
  if (value !== null && (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0))
    throw new Error("Invalid publish file count.");
  return value;
};

const target = fields({
  kind: oneOf("cloudflare-pages"),
  accountId: string(64),
  project: string(64),
  branch: string(100),
  directory: string(300),
  keyId: identifier,
});

const record = fields({
  id: identifier,
  status: oneOf("running", "succeeded", "failed"),
  startedAt: string(64),
  endedAt: nullable(string(64)),
  url: nullable(string(500)),
  error: nullable(string(600)),
  files,
  project: string(64),
});

const state = fields({
  target: nullable(target),
  history: list(record, 20),
  keys: list(fields({ id: identifier, name: string(200) }), 200),
});

export const WORKSPACE_PUBLISH_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [WORKSPACE_PUBLISH_ROUTES.state, adminRoute(fields({ agentId: identifier }), state)],
  [WORKSPACE_PUBLISH_ROUTES.target, adminRoute(fields({ agentId: identifier, target: nullable(target) }), state)],
  [WORKSPACE_PUBLISH_ROUTES.publish, adminRoute(fields({ agentId: identifier }), fields({ record }))],
]);
