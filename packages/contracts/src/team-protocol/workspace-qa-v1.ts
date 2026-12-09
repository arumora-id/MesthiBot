import { adminRoute, fields, identifier, list, nullable, type OptionalRouteCodec, oneOf, string } from "./admin-wire";

export const WORKSPACE_QA_CAPABILITY = "workspace-qa-v1";

export const WORKSPACE_QA_ROUTES = {
  state: "/v1/workspace-qa/state",
  save: "/v1/workspace-qa/save",
  status: "/v1/workspace-qa/status",
  remove: "/v1/workspace-qa/remove",
} as const;

const status = oneOf("untested", "passed", "failed", "waived");
const item = fields({
  id: identifier,
  title: string(200),
  steps: string(4_000),
  expected: string(4_000),
  status,
  tester: nullable(string(120)),
  note: string(4_000),
  updatedAt: string(64),
});
const state = fields({ items: list(item, 500) });

export const WORKSPACE_QA_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [WORKSPACE_QA_ROUTES.state, adminRoute(fields({ agentId: identifier }), state)],
  [
    WORKSPACE_QA_ROUTES.save,
    adminRoute(
      fields({
        agentId: identifier,
        item: fields({ id: identifier, title: string(200), steps: string(4_000), expected: string(4_000) }),
      }),
      state,
    ),
  ],
  [
    WORKSPACE_QA_ROUTES.status,
    adminRoute(fields({ agentId: identifier, itemId: identifier, status, note: string(4_000) }), state),
  ],
  [WORKSPACE_QA_ROUTES.remove, adminRoute(fields({ agentId: identifier, itemId: identifier }), state)],
]);
