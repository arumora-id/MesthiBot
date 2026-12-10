import { WorkspaceTurnCard } from "@mesthibot/ui/features/conversation/WorkspaceTurnCard";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

const meta = {
  title: "Workspace/TurnCard",
  component: WorkspaceTurnCard,
  args: {
    changes: {
      agentId: "agent-dev",
      turnId: "turn-1",
      startedAt: "2026-12-10T07:02:00.000Z",
      files: [
        { path: "src/pages/Login.tsx", status: "added", added: 41, removed: 0 },
        { path: "src/lib/validate-email.ts", status: "modified", added: 6, removed: 2 },
        { path: "src/router.tsx", status: "modified", added: 1, removed: 4 },
        { path: "README.md", status: "modified", added: 3, removed: 0 },
      ],
      truncated: false,
      committable: true,
    },
    onViewChanges: fn(),
    onPreview: fn(),
    onDismiss: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ width: "640px", padding: "24px" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof WorkspaceTurnCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FourFiles: Story = {};
export const WithoutCounts: Story = {
  args: {
    changes: {
      agentId: "agent-dev",
      turnId: "turn-2",
      startedAt: "2026-12-10T07:02:00.000Z",
      files: [{ path: "notes/plan.md", status: "deleted" }],
      truncated: false,
      committable: false,
    },
    onPreview: undefined,
  },
};
