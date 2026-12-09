import { QA_LIMITS, type QaItemDraft, type WorkspaceQaState } from "@mesthibot/contracts/ipc";
import { Effect } from "effect";
import { z } from "zod";
import type { DynamicToolCallParams } from "../protocol";
import { type MesthiBotToolResponse, mesthiBotToolFailure, mesthiBotToolResult } from "./routine-tools";
import { ToolOperationFailed } from "./tool-operation";

const itemSchema = z.strictObject({
  id: z.string().min(1).max(128).optional(),
  title: z.string().min(1).max(QA_LIMITS.title),
  steps: z.string().max(QA_LIMITS.text),
  expected: z.string().max(QA_LIMITS.text),
});
const resultSchema = z.strictObject({
  id: z.string().min(1).max(128),
  status: z.enum(["untested", "passed", "failed"]),
  note: z.string().max(QA_LIMITS.text),
});

export const QA_TOOL_DEFINITIONS = [
  {
    name: "qa_checklist",
    description:
      "Read the QA checklist of your workspace (.mesthibot/qa.json): each scenario with its steps, expected result, status (untested, passed, failed, waived), tester and note, and whether the release gate is open. Publishing is blocked while any item is failed or untested.",
    shape: {},
  },
  {
    name: "qa_save_item",
    description:
      "Add a QA scenario, or change one by id. Use it to turn test cases the user gives you (a file, a table, a list) into checklist items: one clear title, numbered steps, and the expected result. Changing the steps or expected result of an item marks it untested again.",
    shape: itemSchema.shape,
  },
  {
    name: "qa_record_result",
    description:
      "Record the result of one QA scenario after you ran its steps, for example in the browser: passed or failed, with a short note of what you saw. For a failure, say what happened instead and where. Only a person can waive an item.",
    shape: resultSchema.shape,
  },
] as const;

export interface AgentQaTools {
  state(agentId: string): Promise<WorkspaceQaState>;
  save(agentId: string, item: QaItemDraft): Promise<WorkspaceQaState>;
  record(
    agentId: string,
    itemId: string,
    status: "untested" | "passed" | "failed",
    note: string,
  ): Promise<WorkspaceQaState>;
}

function summary(state: WorkspaceQaState) {
  return {
    gate: state.gate,
    items: state.items.map(({ id, title, steps, expected, status, tester, note }) => ({
      id,
      title,
      steps,
      expected,
      status,
      tester,
      note,
    })),
  };
}

function call<T>(run: () => Promise<T>) {
  return Effect.tryPromise({ try: run, catch: (cause) => cause }).pipe(
    Effect.map((value) => ({ ok: true as const, value })),
    Effect.catch((error) => Effect.succeed({ ok: false as const, error })),
  );
}

export const handleQaTool = Effect.fn("QaTools.handle")(
  function* (
    params: DynamicToolCallParams,
    agentId: string,
    tools: AgentQaTools | null,
  ): Effect.fn.Return<MesthiBotToolResponse | null, ToolOperationFailed> {
    if (!QA_TOOL_DEFINITIONS.some((definition) => definition.name === params.tool)) return null;
    if (!tools) return mesthiBotToolFailure("QA is unavailable on this server.");
    const answer = (run: () => Promise<WorkspaceQaState>) =>
      call(run).pipe(
        Effect.map((result) =>
          result.ok
            ? mesthiBotToolResult(summary(result.value))
            : mesthiBotToolFailure(result.error instanceof Error ? result.error.message : String(result.error)),
        ),
      );
    if (params.tool === "qa_checklist") return yield* answer(() => tools.state(agentId));
    if (params.tool === "qa_save_item") {
      const input = itemSchema.parse(params.arguments ?? {}, { reportInput: true });
      const draft: QaItemDraft = {
        id: input.id ?? crypto.randomUUID(),
        title: input.title,
        steps: input.steps,
        expected: input.expected,
      };
      return yield* answer(() => tools.save(agentId, draft));
    }
    const input = resultSchema.parse(params.arguments ?? {}, { reportInput: true });
    return yield* answer(() => tools.record(agentId, input.id, input.status, input.note));
  },
  Effect.catchDefect((cause) => Effect.fail(new ToolOperationFailed({ cause }))),
);
