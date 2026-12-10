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

export const WORKSPACE_CHANGES_HISTORY_CAPABILITY = "workspace-changes-history-v1";

export const WORKSPACE_CHANGES_HISTORY_ROUTES = {
  turns: "/v1/workspace-changes/turns",
  turn: "/v1/workspace-changes/turn",
  turnDiff: "/v1/workspace-changes/turn-diff",
} as const;

const path = string(4_096);
const turnId = string(200);

export const WORKSPACE_CHANGES_HISTORY_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [
    WORKSPACE_CHANGES_HISTORY_ROUTES.turns,
    adminRoute(fields({ agentId: identifier }), fields({ turns: list(fields({ turnId, startedAt: string(64) }), 20) })),
  ],
  [
    WORKSPACE_CHANGES_HISTORY_ROUTES.turn,
    adminRoute(
      fields({ agentId: identifier, turnId }),
      fields({
        changes: nullable(
          fields({
            agentId: identifier,
            turnId,
            startedAt: string(64),
            files: list(
              fields({ path, status: oneOf("added", "modified", "deleted"), added: count, removed: count }),
              500,
            ),
            truncated: boolean,
            committable: boolean,
          }),
        ),
      }),
    ),
  ],
  [
    WORKSPACE_CHANGES_HISTORY_ROUTES.turnDiff,
    adminRoute(fields({ agentId: identifier, turnId, path }), fields({ diff: string(300_000) })),
  ],
]);
