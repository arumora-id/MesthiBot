import { AGENT_ROLES, type AgentRole } from "@mesthibot/contracts/agent-tool-policy";
import type { AppTextKey } from "@mesthibot/i18n";
import { NativeSelect } from "@mesthibot/ui";
import { useText } from "@mesthibot/ui/text";
import { createEffect, createSignal, For, Show } from "solid-js";

export interface AgentRoleCalls {
  load: (agentId: string) => Promise<AgentRole>;
  set: (agentId: string, role: AgentRole) => Promise<AgentRole>;
  editable: boolean;
}

const ROLE_LABELS = {
  chat: "agentSettings.role.chat",
  developer: "agentSettings.role.developer",
  reviewer: "agentSettings.role.reviewer",
  custom: "agentSettings.role.custom",
} as const satisfies Record<AgentRole, AppTextKey>;

const ROLE_HINTS = {
  chat: "agentSettings.role.chatHint",
  developer: "agentSettings.role.developerHint",
  reviewer: "agentSettings.role.reviewerHint",
  custom: "agentSettings.role.customHint",
} as const satisfies Record<AgentRole, AppTextKey>;

export function AgentRoleRow(props: { agentId: string; calls: AgentRoleCalls }) {
  const { t } = useText();
  const [role, setRole] = createSignal<AgentRole | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);

  createEffect(
    () => props.agentId,
    (agentId) => {
      setRole(null);
      setError(null);
      void props.calls.load(agentId).then(
        (next) => {
          if (props.agentId === agentId) setRole(next);
        },
        (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)),
      );
    },
  );

  const choose = (next: AgentRole) => {
    const agentId = props.agentId;
    setBusy(true);
    setError(null);
    void props.calls
      .set(agentId, next)
      .then(
        (saved) => {
          if (props.agentId === agentId) setRole(saved);
        },
        (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)),
      )
      .finally(() => setBusy(false));
  };

  return (
    <div class="agent-role-row">
      <label class="agent-role-label" for={`agent-role-${props.agentId}`}>
        {t("agentSettings.role.title")}
      </label>
      <NativeSelect
        id={`agent-role-${props.agentId}`}
        size="sm"
        value={role() ?? ""}
        disabled={!props.calls.editable || busy() || role() === null}
        onChange={(event) => {
          const next = AGENT_ROLES.find((candidate) => candidate === event.currentTarget.value);
          if (next) choose(next);
        }}
      >
        <For each={AGENT_ROLES}>{(option) => <option value={option}>{t(ROLE_LABELS[option])}</option>}</For>
      </NativeSelect>
      <Show when={role()}>{(current) => <p class="agent-role-hint">{t(ROLE_HINTS[current()])}</p>}</Show>
      <Show when={error()}>{(message) => <p class="agent-role-error">{message()}</p>}</Show>
    </div>
  );
}
