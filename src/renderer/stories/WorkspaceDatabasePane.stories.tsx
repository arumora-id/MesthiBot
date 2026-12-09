import type { WorkspaceDatabaseState } from "@mesthibot/contracts/ipc";
import { WorkspaceDatabasePane } from "@mesthibot/ui/features/conversation/WorkspaceDatabasePane";
import type { Meta, StoryObj } from "storybook-solidjs-vite";

const state: WorkspaceDatabaseState = {
  connections: [
    {
      id: "db-main",
      name: "Shop database",
      kind: "postgres",
      host: "db.example.com",
      port: 5432,
      database: "shop",
      user: "app_reader",
      credentialId: "vault-db",
      ssl: true,
      path: "",
      readOnly: true,
      production: true,
    },
  ],
  credentials: [{ id: "vault-db", name: "db.example.com (app_reader)" }],
};

const meta = {
  title: "Workspace/DatabasePane",
  component: WorkspaceDatabasePane,
  parameters: { layout: "fullscreen" },
  args: {
    state,
    selectedId: "db-main",
    tables: [
      { schema: "public", name: "customers", kind: "table" },
      { schema: "public", name: "orders", kind: "table" },
      { schema: "public", name: "monthly_revenue", kind: "view" },
    ],
    result: {
      columns: ["id", "name", "city", "created_at"],
      rows: [
        ["1", "Toko Sinar", "Jakarta", "2026-11-02T08:00:00.000Z"],
        ["2", "CV Maju", "Bandung", "2026-11-05T10:30:00.000Z"],
        ["3", "Warung Bu Sri", null, "2026-11-09T14:12:00.000Z"],
      ],
      rowCount: 3,
      truncated: false,
      durationMs: 18,
      statement: "read",
    },
    error: null,
    busy: false,
    sql: 'SELECT * FROM "public"."customers" LIMIT 100',
    confirmWrite: false,
    canManage: true,
    onSelect: () => undefined,
    onSqlChange: () => undefined,
    onRun: () => undefined,
    onConfirmWrite: () => undefined,
    onCancelWrite: () => undefined,
    onOpenTable: () => undefined,
    onSave: () => undefined,
    onRemove: () => undefined,
  },
  render: (args) => (
    <div style={{ display: "flex", height: "760px", width: "460px" }}>
      <WorkspaceDatabasePane {...args} />
    </div>
  ),
} satisfies Meta<typeof WorkspaceDatabasePane>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithResults: Story = {};
export const ConfirmProductionWrite: Story = {
  args: { sql: "UPDATE customers SET city = 'Solo' WHERE id = 3", confirmWrite: true, result: null },
};
export const NoConnections: Story = { args: { state: { connections: [], credentials: [] }, selectedId: null } };
