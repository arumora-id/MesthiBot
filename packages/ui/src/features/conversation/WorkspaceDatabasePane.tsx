import type {
  DatabaseConnection,
  DatabaseKind,
  DatabaseQueryResult,
  DatabaseTable,
  WorkspaceDatabaseState,
} from "@mesthibot/contracts/ipc";
import type { AppTextKey } from "@mesthibot/i18n";
import { Button, Field, Input, NativeSelect, SwitchField, Textarea } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import { createMemo, createSignal, For, Show } from "solid-js";
import "./workspace-changes.css";
import "./workspace-database.css";

export type WorkspaceDatabaseMode = "data" | "sql" | "structure";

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
  mode: WorkspaceDatabaseMode;
  table: DatabaseTable | null;
  filter: string;
  page: number;
  pageSize: number;
  total: number | null;
  data: DatabaseQueryResult | null;
  structure: DatabaseQueryResult | null;
  onSelect: (connectionId: string) => void;
  onSqlChange: (sql: string) => void;
  onRun: () => void;
  onConfirmWrite: () => void;
  onCancelWrite: () => void;
  onOpenTable: (table: DatabaseTable) => void;
  onSave: (connection: DatabaseConnection) => void;
  onRemove: (connectionId: string) => void;
  onMode: (mode: WorkspaceDatabaseMode) => void;
  onFilter: (filter: string) => void;
  onPage: (page: number) => void;
}

const DEFAULT_PORTS: Readonly<Record<DatabaseKind, number | null>> = { postgres: 5432, mysql: 3306, sqlite: null };

const MODES = [
  ["data", "conversation.workspaceDatabase.modeData"],
  ["sql", "conversation.workspaceDatabase.modeSql"],
  ["structure", "conversation.workspaceDatabase.modeStructure"],
] as const satisfies readonly (readonly [WorkspaceDatabaseMode, AppTextKey])[];

const SENSITIVE_COLUMN =
  /(phone|mobile|email|e_mail|password|passwd|secret|token|api_?key|ssn|nik|ktp|npwp|card|iban|account_?number|address|birth)/iu;

function maskValue(value: string): string {
  return value.length > 4 ? `•••• ${value.slice(-4)}` : "••••";
}

function csvCell(value: string | null): string {
  if (value === null) return "";
  return /[",\n\r]/u.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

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

function ResultGrid(props: {
  result: DatabaseQueryResult;
  name: string;
  canReveal: boolean;
  footer?: string | undefined;
}) {
  const { t } = useText();
  const [revealed, setRevealed] = createSignal(false);
  const masked = createMemo(() => props.result.columns.map((column) => SENSITIVE_COLUMN.test(column)));
  const maskedNames = () => props.result.columns.filter((_column, index) => masked()[index]);
  const shown = (value: string | null, index: number) =>
    value === null || revealed() || !masked()[index] ? value : maskValue(value);
  const exportCsv = () => {
    const lines = [
      props.result.columns.map(csvCell).join(","),
      ...props.result.rows.map((row) => row.map((value, index) => csvCell(shown(value, index))).join(",")),
    ];
    const url = URL.createObjectURL(new Blob([`${lines.join("\n")}\n`], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${props.name}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <div class="workspace-database-grid">
        <table>
          <thead>
            <tr>
              <For each={props.result.columns}>{(column) => <th scope="col">{column}</th>}</For>
            </tr>
          </thead>
          <tbody>
            <For each={props.result.rows}>
              {(row) => (
                <tr>
                  <For each={row}>
                    {(value, index) => (
                      <td data-null={value === null ? "" : undefined}>{shown(value, index()) ?? "NULL"}</td>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <div class="workspace-database-footer">
        <Show when={props.footer}>{(footer) => <span>{footer()}</span>}</Show>
        <Show when={maskedNames().length > 0 && !revealed()}>
          <span>{t("conversation.workspaceDatabase.masked", { columns: maskedNames().join(", ") })}</span>
        </Show>
        <span class="workspace-panel-spacer" />
        <Show when={props.canReveal && maskedNames().length > 0}>
          <Button variant="ghost" size="xs" onClick={() => setRevealed(!revealed())}>
            {revealed()
              ? t("conversation.workspaceDatabase.maskValues")
              : t("conversation.workspaceDatabase.showValues")}
          </Button>
        </Show>
        <Show when={props.result.columns.length > 0}>
          <Button variant="ghost" size="xs" onClick={exportCsv}>
            {t("conversation.workspaceDatabase.exportCsv")}
          </Button>
        </Show>
      </div>
    </>
  );
}

export function WorkspaceDatabasePane(props: WorkspaceDatabasePaneProps) {
  const { t, format } = useText();
  const [draft, setDraft] = createSignal<DatabaseConnection | null>(null);
  const [filterText, setFilterText] = createSignal(props.filter);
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
  const schemas = createMemo(() => {
    const groups = new Map<string, { tables: DatabaseTable[]; views: DatabaseTable[] }>();
    for (const table of props.tables ?? []) {
      const key = table.schema ?? "";
      const group = groups.get(key) ?? { tables: [], views: [] };
      (table.kind === "view" ? group.views : group.tables).push(table);
      groups.set(key, group);
    }
    return [...groups.entries()].map(([name, group]) => ({ name, ...group }));
  });
  const isOpen = (table: DatabaseTable) =>
    props.table !== null && props.table.name === table.name && props.table.schema === table.schema;
  const pageInfo = () => {
    const rows = props.data?.rows.length ?? 0;
    const from = rows === 0 ? 0 : props.page * props.pageSize + 1;
    const to = props.page * props.pageSize + rows;
    return props.total === null
      ? t("conversation.workspaceDatabase.pageNoTotal", { from: format.number(from), to: format.number(to) })
      : t("conversation.workspaceDatabase.page", {
          from: format.number(from),
          to: format.number(to),
          total: format.number(props.total),
        });
  };
  const lastPage = () =>
    props.total === null
      ? (props.data?.rows.length ?? 0) < props.pageSize
      : (props.page + 1) * props.pageSize >= props.total;
  const tableList = (items: readonly DatabaseTable[]) => (
    <ul class="workspace-database-tree-list">
      <For each={items}>
        {(table) => (
          <li>
            <Button
              variant="ghost"
              size="xs"
              class="workspace-database-tree-item"
              aria-current={isOpen(table) ? "true" : undefined}
              onClick={() => props.onOpenTable(table)}
            >
              {table.name}
            </Button>
          </li>
        )}
      </For>
    </ul>
  );

  return (
    <div class="workspace-changes-scroll workspace-database">
      <div class="workspace-database-toolbar">
        <Show when={connections().length > 0}>
          <NativeSelect
            class="workspace-database-connection"
            value={props.selectedId ?? ""}
            aria-label={t("conversation.workspaceDatabase.connection")}
            onChange={(event) => props.onSelect(event.currentTarget.value)}
          >
            <For each={connections()}>{(connection) => <option value={connection.id}>{connection.name}</option>}</For>
          </NativeSelect>
        </Show>
        <Show when={selected()}>
          {(current) => (
            <span class="workspace-database-env" data-production={current().production ? "" : undefined}>
              {current().production
                ? t("conversation.workspaceDatabase.envProduction")
                : t("conversation.workspaceDatabase.envDevelopment")}
              {" · "}
              {current().readOnly
                ? t("conversation.workspaceDatabase.accessReadOnly")
                : t("conversation.workspaceDatabase.accessReadWrite")}
            </span>
          )}
        </Show>
        <span class="workspace-panel-spacer" />
        <Show when={selected()}>
          <fieldset class="workspace-database-modes" aria-label={t("conversation.workspaceDatabase.modes")}>
            <For each={MODES}>
              {([mode, label]) => (
                <Button
                  variant="ghost"
                  size="xs"
                  aria-pressed={props.mode === mode ? "true" : "false"}
                  onClick={() => props.onMode(mode)}
                >
                  {t(label)}
                </Button>
              )}
            </For>
          </fieldset>
        </Show>
        <Show when={props.canManage && !draft()}>
          <Show when={selected()}>
            {(current) => (
              <Button variant="ghost" size="xs" onClick={() => setDraft({ ...current() })}>
                {t("conversation.workspaceDatabase.edit")}
              </Button>
            )}
          </Show>
          <Button variant="secondary" size="xs" onClick={() => setDraft(blankConnection())}>
            {t("conversation.workspaceDatabase.add")}
          </Button>
        </Show>
      </div>
      <Show when={selected()}>
        {(current) => (
          <p class="workspace-database-banner" data-production={current().production ? "" : undefined}>
            {current().production
              ? t("conversation.workspaceDatabase.bannerProduction")
              : current().readOnly
                ? t("conversation.workspaceDatabase.bannerReadOnly")
                : t("conversation.workspaceDatabase.bannerWritable")}
          </p>
        )}
      </Show>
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
          <div class="workspace-database-split">
            <nav class="workspace-database-tree" aria-label={t("conversation.workspaceDatabase.tables")}>
              <Show
                when={props.tables !== null}
                fallback={<p class="workspace-changes-empty">{t("conversation.workspaceDatabase.loading")}</p>}
              >
                <For each={schemas()}>
                  {(schema) => (
                    <details open class="workspace-database-schema">
                      <summary>{schema.name || t("conversation.workspaceDatabase.defaultSchema")}</summary>
                      <Show when={schema.tables.length > 0}>
                        <details open>
                          <summary>
                            {t("conversation.workspaceDatabase.tablesCount", { count: schema.tables.length })}
                          </summary>
                          {tableList(schema.tables)}
                        </details>
                      </Show>
                      <Show when={schema.views.length > 0}>
                        <details>
                          <summary>
                            {t("conversation.workspaceDatabase.viewsCount", { count: schema.views.length })}
                          </summary>
                          {tableList(schema.views)}
                        </details>
                      </Show>
                    </details>
                  )}
                </For>
              </Show>
            </nav>
            <div class="workspace-database-main">
              <Show when={props.mode === "data"}>
                <Show
                  when={props.table}
                  fallback={<p class="workspace-changes-empty">{t("conversation.workspaceDatabase.chooseTable")}</p>}
                >
                  {(table) => (
                    <>
                      <form
                        class="workspace-database-filter"
                        onSubmit={(event) => {
                          event.preventDefault();
                          props.onFilter(filterText());
                        }}
                      >
                        <Input
                          value={filterText()}
                          spellcheck={false}
                          aria-label={t("conversation.workspaceDatabase.filter")}
                          placeholder={t("conversation.workspaceDatabase.filterPlaceholder")}
                          onInput={(event) => setFilterText(event.currentTarget.value)}
                        />
                        <Button type="submit" variant="secondary" size="sm" disabled={props.busy}>
                          {t("conversation.workspaceDatabase.apply")}
                        </Button>
                      </form>
                      <Show
                        when={props.data}
                        fallback={<p class="workspace-changes-empty">{t("conversation.workspaceDatabase.loading")}</p>}
                      >
                        {(data) => (
                          <ResultGrid
                            result={data()}
                            name={tableName(table())}
                            canReveal={props.canManage}
                            footer={pageInfo()}
                          />
                        )}
                      </Show>
                      <div class="workspace-changes-actions">
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={props.busy || props.page === 0}
                          onClick={() => props.onPage(props.page - 1)}
                        >
                          {t("conversation.workspaceDatabase.previous")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={props.busy || lastPage()}
                          onClick={() => props.onPage(props.page + 1)}
                        >
                          {t("conversation.workspaceDatabase.next")}
                        </Button>
                      </div>
                    </>
                  )}
                </Show>
              </Show>
              <Show when={props.mode === "structure"}>
                <Show
                  when={props.table}
                  fallback={<p class="workspace-changes-empty">{t("conversation.workspaceDatabase.chooseTable")}</p>}
                >
                  {(table) => (
                    <Show
                      when={props.structure}
                      fallback={<p class="workspace-changes-empty">{t("conversation.workspaceDatabase.loading")}</p>}
                    >
                      {(structure) => (
                        <ResultGrid result={structure()} name={`${tableName(table())}-structure`} canReveal={false} />
                      )}
                    </Show>
                  )}
                </Show>
              </Show>
              <Show when={props.mode === "sql"}>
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
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={props.busy}
                      onClick={() => props.onConfirmWrite()}
                    >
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
                        <ResultGrid result={result()} name="query" canReveal={props.canManage} />
                      </Show>
                    </>
                  )}
                </Show>
              </Show>
            </div>
          </div>
        </Show>
      </Show>
    </div>
  );
}
