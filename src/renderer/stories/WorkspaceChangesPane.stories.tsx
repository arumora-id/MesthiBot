import type { WorkspaceTurnChanges } from "@mesthibot/contracts/ipc";
import { WorkspaceChangesPane } from "@mesthibot/ui/features/conversation/WorkspaceChangesPane";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

const changes: WorkspaceTurnChanges = {
  agentId: "agent-dev",
  turnId: "turn-12",
  startedAt: "2026-12-08T03:10:00.000Z",
  files: [
    { path: "src/app.ts", status: "modified" },
    { path: "src/routes/orders.ts", status: "added" },
    { path: "docs/old-notes.md", status: "deleted" },
  ],
  truncated: false,
  committable: true,
};

const diff = [
  "diff --git a/src/app.ts b/src/app.ts",
  "index 3b18e51..b1c9a0f 100644",
  "--- a/src/app.ts",
  "+++ b/src/app.ts",
  "@@ -1,4 +1,5 @@",
  ' import { serve } from "./server";',
  "-const port = 3000;",
  "+const port = Number(process.env.PORT ?? 3000);",
  '+const host = process.env.HOST ?? "0.0.0.0";',
  " serve({ port });",
].join("\n");

const meta = {
  title: "Workspace/ChangesPane",
  component: WorkspaceChangesPane,
  parameters: { layout: "fullscreen" },
  args: {
    changes,
    error: null,
    selectedPath: "src/app.ts",
    diff,
    busy: false,
    onSelect: () => undefined,
    onRefresh: () => undefined,
    onUndo: () => undefined,
    onCommit: () => undefined,
  },
  render: (args) => (
    <div style={{ display: "flex", height: "560px", width: "420px" }}>
      <WorkspaceChangesPane {...args} />
    </div>
  ),
} satisfies Meta<typeof WorkspaceChangesPane>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithDiff: Story = {};
export const NoChanges: Story = { args: { changes: { ...changes, files: [] }, selectedPath: null, diff: null } };
export const Loading: Story = { args: { changes: undefined, selectedPath: null, diff: null } };
