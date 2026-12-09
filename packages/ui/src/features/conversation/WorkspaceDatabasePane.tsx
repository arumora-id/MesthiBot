import type {
  DatabaseConnection,
  DatabaseKind,
  DatabaseQueryResult,
  DatabaseTable,
  WorkspaceDatabaseState,
} from "@mesthibot/contracts/ipc";
import { Button, Field, Input, NativeSelect, SwitchField, Textarea } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import "./workspace-changes.css";
import "./workspace-database.css";

export interface WorkspaceDatabasePaneProps {
  state: WorkspaceDatabaseState | undefined;
  selectedId: string | null;
  tables: DatabaseTable[] | null;
  result: DatabaseQueryResult | null;
  error: string | null;
  busy: boolean;
  sql: string;
  confirmWrite: boolean;
  canManage: boolean;
  resizer?: JSX.Element;
  onSelect: (connectionId: string) => void;
  onSqlChange: (sql: string) => void;
  onRun: () => void;
  onConfirmWrite: () => void;
  onCancelWrite: () => void;
  onOpenTable: (table: DatabaseTable) => void;
  onSave: (connection: DatabaseConnection) => void;
  onRemove: (connectionId: string) => void;
}

const DEFAULT_PORTS: Readonly<Record<DatabaseKind, number | null>> = { postgres: 5432, mysql: 3306, sqlite: null };

function blankConnection(): DatabaseConnection {
  return {
    id: crypto.randomUUID(),
    name: "",
    kind: "postgres",
    host: "",
    port: 5432,
    database: "",
    user: "",
    credentialId: null,
    ssl: true,
    path: "",
    readOnly: true,
    production: false,
  };
}

export function WorkspaceDatabasePane(props: WorkspaceDatabasePaneProps) {
  const { t } = useText();
  const [draft, setDraft] = createSignal<DatabaseConnection | null>(null);
  const connections = () => props.state?.connections ?? [];
  const selected = () => connections().find((connection) => connection.id === props.selectedId) ?? null;
  const patch = (change: Partial<DatabaseConnection>) =>
    setDraft((current) => (current ? { ...current, ...change } : current));
  const draftReady = () => {
    const current = draft();
    if (!current || current.name.trim().length === 0) return false;
    return current.kind === "sqlite" ? current.path.trim().length > 0 : current.host.trim().length > 0;
  };
  const tableName = (table: DatabaseTable) => (table.schema ? `${table.schema}.${table.name}` : table.name);

  return (
    <aside
      id="workspace-database-panel"
      class="browser-panel workspace-changes-pane"
      aria-label={t("conversation.sidePanel.pane.database")}
    >
      {props.resizer}
      <div class="workspace-changes-scroll">
        <div class="workspace-changes-toolbar">
          <p class="workspace-changes-title">{t("conversation.workspaceDatabase.title")}</p>
          <Show when={props.canManage && !draft()}>
            <div class="workspace-changes-actions">
              <Show when={selected()}>
                {(current) => (
                  <Button variant="ghost" size="sm" onClick={() => setDraft({ ...current() })}>
                    {t("conversation.workspaceDatabase.edit")}
                  </Button>
                )}
              </Show>
              <Button variant="secondary" size="sm" onClick={() => setDraft(blankConnection())}>
                {t("conversation.workspaceDatabase.add")}
              </Button>
            </div>
          </Show>
        </div>
        <Show when={props.error}>{(error) => <p class="workspace-changes-error">{error()}</p>}</Show>
        <Show when={draft()}>
          {(current) => (
            <div class="workspace-publish-form">
              <Field label={t("conversation.workspaceDatabase.name")}>
                <Input
                  value={current().name}
                  maxlength={80}
                  onInput={(event) => patch({ name: event.currentTarget.value })}
                />
              </Field>
              <Field label={t("conversation.workspaceDatabase.kind")}>
                <NativeSelect
                  value={current().kind}
                  onChange={(event) => {
                    const kind = event.currentTarget.value;
                    if (kind === "postgres" || kind === "mysql" || kind === "sqlite")
                      patch({ kind, port: DEFAULT_PORTS[kind] });
                  }}
                >
                  <option value="postgres">{t("conversation.workspaceDatabase.kindPostgres")}</option>
                  <option value="mysql">{t("conversation.workspaceDatabase.kindMysql")}</option>
                  <option value="sqlite">{t("conversation.workspaceDatabase.kindSqlite")}</option>
                </NativeSelect>
              </Field>
              <Show
                when={current().kind !== "sqlite"}
                fallback={
                  <Field label={t("conversation.workspaceDatabase.path")}>
                    <Input
                      value={current().path}
                      maxlength={500}
                      placeholder={t("conversation.workspaceDatabase.pathPlaceholder")}
                      onInput={(event) => patch({ path: event.currentTarget.value })}
                    />
                  </Field>
                }
              >
                <Field label={t("conversation.workspaceDatabase.host")}>
                  <Input
                    value={current().host}
                    maxlength={255}
                    onInput={(event) => patch({ host: event.currentTarget.value.trim() })}
                  />
                </Field>
                <Field label={t("conversation.workspaceDatabase.port")}>
                  <Input
                    value={current().port === null ? "" : String(current().port)}
                    inputmode="numeric"
                    maxlength={5}
                    onInput={(event) => {
                      const port = Number.parseInt(event.currentTarget.value, 10);
                      patch({ port: Number.isInteger(port) && port > 0 && port < 65_536 ? port : null });
                    }}
                  />
                </Field>
                <Field label={t("conversation.workspaceDatabase.database")}>
                  <Input
                    value={current().database}
                    maxlength={128}
                    onInput={(event) => patch({ database: event.currentTarget.value })}
                  />
                </Field>
                <Field label={t("conversation.workspaceDatabase.credential")}>
                  <NativeSelect
                    value={current().credentialId ?? ""}
                    onChange={(event) => patch({ credentialId: event.currentTarget.value || null })}
                  >
                    <option value="">{t("conversation.workspaceDatabase.noCredential")}</option>
                    <For each={props.state?.credentials ?? []}>
                      {(credential) => <option value={credential.id}>{credential.name}</option>}
                    </For>
                  </NativeSelect>
                </Field>
                <SwitchField
                  checked={current().ssl}
                  onChange={(on: boolean) => patch({ ssl: on })}
                  label={t("conversation.workspaceDatabase.ssl")}
                />
              </Show>
              <SwitchField
                checked={current().readOnly}
                onChange={(on: boolean) => patch({ readOnly: on })}
                label={t("conversation.workspaceDatabase.readOnly")}
                description={t("conversation.workspaceDatabase.readOnlyHint")}
              />
              <SwitchField
                checked={current().production}
                onChange={(on: boolean) => patch({ production: on })}
                label={t("conversation.workspaceDatabase.production")}
              />
              <div class="workspace-changes-actions">
                <Button
                  size="sm"
                  disabled={props.busy || !draftReady()}
                  onClick={() => {
                    props.onSave({ ...current(), name: current().name.trim(), path: current().path.trim() });
                    setDraft(null);
                  }}
                >
                  {t("conversation.workspaceDatabase.save")}
                </Button>
                <Show when={connections().some((connection) => connection.id === current().id)}>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={props.busy}
                    onClick={() => {
                      props.onRemove(current().id);
                      setDraft(null);
                    }}
                  >
                    {t("conversation.workspaceDatabase.remove")}
                  </Button>
                </Show>
                <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
                  {t("conversation.workspaceChanges.cancel")}
                </Button>
              </div>
            </div>
          )}
        </Show>
        <Show
          when={props.state !== undefined}
          fallback={<p class="workspace-changes-empty">{t("conversation.workspaceDatabase.loading")}</p>}
        >
          <Show
            when={connections().length > 0}
            fallback={<p class="workspace-changes-empty">{t("conversation.workspaceDatabase.none")}</p>}
          >
            <Field label={t("conversation.workspaceDatabase.connection")}>
              <NativeSelect
                value={props.selectedId ?? ""}
                onChange={(event) => props.onSelect(event.currentTarget.value)}
              >
                <For each={connections()}>
                  {(connection) => <option value={connection.id}>{connection.name}</option>}
                </For>
              </NativeSelect>
            </Field>
            <Show when={selected()}>
              {(current) => (
                <p class="workspace-database-flags">
                  {current().readOnly
                    ? t("conversation.workspaceDatabase.flagReadOnly")
                    : t("conversation.workspaceDatabase.flagWritable")}
                  <Show when={current().production}>
                    <span class="workspace-database-production">
                      {t("conversation.workspaceDatabase.flagProduction")}
                    </span>
                  </Show>
                </p>
              )}
            </Show>
            <Show when={(props.tables?.length ?? 0) > 0}>
              <ul class="workspace-database-tables" aria-label={t("conversation.workspaceDatabase.tables")}>
                <For each={props.tables ?? []}>
                  {(table) => (
                    <li>
                      <Button
                        variant="ghost"
                        size="sm"
                        class="workspace-changes-row"
                        onClick={() => props.onOpenTable(table)}
                      >
                        <span class="workspace-runs-status">{table.kind === "view" ? "view" : "table"}</span>
                        <span class="workspace-changes-path">{tableName(table)}</span>
                      </Button>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
            <Textarea
              class="workspace-database-sql"
              value={props.sql}
              rows={5}
              spellcheck={false}
              aria-label={t("conversation.workspaceDatabase.sql")}
              placeholder={t("conversation.workspaceDatabase.sqlPlaceholder")}
              onInput={(event) => props.onSqlChange(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  props.onRun();
                }
              }}
            />
            <div class="workspace-changes-actions">
              <Show
                when={props.confirmWrite}
                fallback={
                  <Button
                    size="sm"
                    disabled={props.busy || props.sql.trim().length === 0}
                    onClick={() => props.onRun()}
                  >
                    {t("conversation.workspaceDatabase.run")}
                  </Button>
                }
              >
                <p class="workspace-changes-confirm">
                  {selected()?.production
                    ? t("conversation.workspaceDatabase.confirmProduction", { name: selected()?.name ?? "" })
                    : t("conversation.workspaceDatabase.confirmWrite", { name: selected()?.name ?? "" })}
                </p>
                <Button variant="destructive" size="sm" disabled={props.busy} onClick={() => props.onConfirmWrite()}>
                  {t("conversation.workspaceDatabase.runWrite")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => props.onCancelWrite()}>
                  {t("conversation.workspaceChanges.cancel")}
                </Button>
              </Show>
            </div>
            <Show when={props.result}>
              {(result) => (
                <>
                  <p class="workspace-changes-empty">
                    {result().columns.length === 0
                      ? t("conversation.workspaceDatabase.changed", {
                          count: result().rowCount,
                          ms: String(result().durationMs),
                        })
                      : t("conversation.workspaceDatabase.rows", {
                          count: result().rowCount,
                          ms: String(result().durationMs),
                        })}
                  </p>
                  <Show when={result().truncated}>
                    <p class="workspace-changes-empty">{t("conversation.workspaceDatabase.truncated")}</p>
                  </Show>
                  <Show when={result().columns.length > 0}>
                    <div class="workspace-database-grid">
                      <table>
                        <thead>
                          <tr>
                            <For each={result().columns}>{(column) => <th scope="col">{column}</th>}</For>
                          </tr>
                        </thead>
                        <tbody>
                          <For each={result().rows}>
                            {(row) => (
                              <tr>
                                <For each={row}>
                                  {(value) => (
                                    <td data-null={value === null ? "" : undefined}>
                                      {value === null ? "NULL" : value}
                                    </td>
                                  )}
                                </For>
                              </tr>
                            )}
                          </For>
                        </tbody>
                      </table>
                    </div>
                  </Show>
                </>
              )}
            </Show>
          </Show>
        </Show>
      </div>
    </aside>
  );
}
