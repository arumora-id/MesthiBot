import type { WorkspacePublishState, WorkspaceRunsState } from "@mesthibot/contracts/ipc";
import { WorkspacePublishSection } from "@mesthibot/ui/features/conversation/WorkspacePublishSection";
import { WorkspaceRunsPane } from "@mesthibot/ui/features/conversation/WorkspaceRunsPane";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

const state: WorkspaceRunsState = {
  scripts: [
    { id: "npm:dev", label: "dev", command: "bun run dev", source: "package.json" },
    { id: "npm:build", label: "build", command: "bun run build", source: "package.json" },
    { id: "npm:test", label: "test", command: "bun run test", source: "package.json" },
    { id: "make:migrate", label: "migrate", command: "make migrate", source: "Makefile" },
  ],
  runs: [
    {
      runId: "run-3",
      agentId: "agent-dev",
      scriptId: "npm:dev",
      command: "bun run dev",
      status: "running",
      exitCode: null,
      startedAt: "2026-12-08T03:12:40.000Z",
      endedAt: null,
      ports: [5173],
    },
    {
      runId: "run-2",
      agentId: "agent-dev",
      scriptId: "npm:test",
      command: "bun run test",
      status: "failed",
      exitCode: 1,
      startedAt: "2026-12-08T03:10:05.000Z",
      endedAt: "2026-12-08T03:10:19.000Z",
      ports: [],
    },
    {
      runId: "run-1",
      agentId: "agent-dev",
      scriptId: "npm:build",
      command: "bun run build",
      status: "succeeded",
      exitCode: 0,
      startedAt: "2026-12-08T03:08:00.000Z",
      endedAt: "2026-12-08T03:08:31.000Z",
      ports: [],
    },
  ],
};

const log = [
  "$ vite --host 0.0.0.0",
  "",
  "  VITE v7.1.2  ready in 412 ms",
  "",
  "  ➜  Local:   http://localhost:5173/",
  "  ➜  Network: http://10.0.0.12:5173/",
].join("\n");

const meta = {
  title: "Workspace/RunPane",
  component: WorkspaceRunsPane,
  parameters: { layout: "fullscreen" },
  args: {
    state,
    error: null,
    selectedRunId: "run-3",
    log,
    busy: false,
    canRun: true,
    onRefresh: () => undefined,
    onStart: () => undefined,
    onStop: () => undefined,
    onSelect: () => undefined,
    onPreview: () => undefined,
  },
  render: (args) => (
    <div style={{ display: "flex", height: "640px", width: "420px" }}>
      <WorkspaceRunsPane {...args} />
    </div>
  ),
} satisfies Meta<typeof WorkspaceRunsPane>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = {};
export const NoScripts: Story = { args: { state: { scripts: [], runs: [] }, selectedRunId: null, log: null } };
export const ReadOnlyMember: Story = { args: { canRun: false } };

const publishState: WorkspacePublishState = {
  target: {
    kind: "cloudflare-pages",
    accountId: "0123456789abcdef0123456789abcdef",
    project: "demo-site",
    branch: "main",
    directory: "dist",
    keyId: "vault-cloudflare",
  },
  history: [
    {
      id: "publish-2",
      status: "succeeded",
      startedAt: "2026-12-08T03:20:00.000Z",
      endedAt: "2026-12-08T03:20:40.000Z",
      url: "https://abc123.demo-site.pages.dev",
      error: null,
      files: 42,
      project: "demo-site",
    },
    {
      id: "publish-1",
      status: "failed",
      startedAt: "2026-12-08T02:50:00.000Z",
      endedAt: "2026-12-08T02:50:05.000Z",
      url: null,
      error: "Cloudflare: Project not found",
      files: null,
      project: "demo-site",
    },
  ],
  keys: [{ id: "vault-cloudflare", name: "Cloudflare Pages token" }],
};

export const WithPublish: Story = {
  args: {
    publish: (
      <WorkspacePublishSection
        state={publishState}
        busy={false}
        canManage
        onSaveTarget={() => undefined}
        onPublish={() => undefined}
      />
    ),
  },
};
