import {
  adminRoute,
  boolean,
  count,
  fields,
  identifier,
  list,
  nullable,
  type OptionalRouteCodec,
  oneOf,
  string,
} from "./admin-wire";

export const WORKSPACE_CHANGES_CAPABILITY = "workspace-changes-v1";

export const WORKSPACE_CHANGES_ROUTES = {
  latest: "/v1/workspace-changes/latest",
  diff: "/v1/workspace-changes/diff",
  undo: "/v1/workspace-changes/undo",
  commit: "/v1/workspace-changes/commit",
} as const;

const path = string(4_096);

export const WORKSPACE_CHANGES_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [
    WORKSPACE_CHANGES_ROUTES.latest,
    adminRoute(
      fields({ agentId: identifier }),
      fields({
        changes: nullable(
          fields({
            agentId: identifier,
            turnId: string(200),
            startedAt: string(64),
            files: list(fields({ path, status: oneOf("added", "modified", "deleted") }), 500),
            truncated: boolean,
            committable: boolean,
          }),
        ),
      }),
    ),
  ],
  [WORKSPACE_CHANGES_ROUTES.diff, adminRoute(fields({ agentId: identifier, path }), fields({ diff: string(300_000) }))],
  [
    WORKSPACE_CHANGES_ROUTES.undo,
    adminRoute(fields({ agentId: identifier, turnId: string(200) }), fields({ restored: count })),
  ],
  [
    WORKSPACE_CHANGES_ROUTES.commit,
    adminRoute(fields({ agentId: identifier, message: string(500) }), fields({ commit: nullable(string(64)) })),
  ],
]);
