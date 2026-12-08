import {
  type AdminDecoder,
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

export const WORKSPACE_RUNS_CAPABILITY = "workspace-runs-v1";

export const WORKSPACE_RUNS_ROUTES = {
  state: "/v1/workspace-runs/state",
  start: "/v1/workspace-runs/start",
  stop: "/v1/workspace-runs/stop",
  log: "/v1/workspace-runs/log",
} as const;

const exitCode: AdminDecoder = (value) => {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) throw new Error("Invalid exit code.");
  return value;
};

const run = fields({
  runId: identifier,
  agentId: identifier,
  scriptId: string(200),
  command: string(400),
  status: oneOf("running", "succeeded", "failed", "stopped"),
  exitCode: nullable(exitCode),
  startedAt: string(64),
  endedAt: nullable(string(64)),
  ports: list(count, 8),
});

const script = fields({
  id: string(200),
  label: string(200),
  command: string(400),
  source: oneOf("package.json", "Makefile", "composer.json", "dotnet"),
});

const runInput = fields({ agentId: identifier, runId: identifier });

export const WORKSPACE_RUNS_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [
    WORKSPACE_RUNS_ROUTES.state,
    adminRoute(fields({ agentId: identifier }), fields({ scripts: list(script, 100), runs: list(run, 50) })),
  ],
  [WORKSPACE_RUNS_ROUTES.start, adminRoute(fields({ agentId: identifier, scriptId: string(200) }), fields({ run }))],
  [WORKSPACE_RUNS_ROUTES.stop, adminRoute(runInput, fields({ stopped: boolean }))],
  [WORKSPACE_RUNS_ROUTES.log, adminRoute(runInput, fields({ log: string(300_000) }))],
]);
