import { resolveTaskLimits, type SavedTask } from "@keidai/shared";
import { Badge, Button } from "@keidai/ui";
import { Eye, Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { ManagementAgent } from "../../lib/api/agents.js";
import { AgentAvatar } from "../../lib/components/agent-avatar.js";
import { AGENTS_PATH } from "../../shell/navigation.js";
import { taskEditHref } from "../navigation.js";
import { formatScheduleTrigger } from "../utils/format-schedule.js";

function agentInitials(label: string): string {
  return label.slice(0, 2).toUpperCase();
}

export function formatTimeoutLimit(seconds: number | null): string {
  if (seconds === null) {
    return "No limit";
  }
  if (seconds < 60 || seconds % 60 !== 0) {
    return `${seconds}s`;
  }
  return `${seconds / 60} min`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="min-w-0 text-[13px]">{children}</dd>
    </div>
  );
}

/** Read-only summary of a saved task's definition, with a way into the edit form. */
export function TaskConfigCard({
  task,
  agent,
  canEdit,
}: {
  task: SavedTask;
  /** Undefined when the assignee is not a known Fuda agent. */
  agent: ManagementAgent | undefined;
  /** False for archived tasks and for agents the operator can't run. */
  canEdit: boolean;
}) {
  const limits = resolveTaskLimits(task);
  const agentLabel = agent?.name ?? task.assignee;
  const defaultModel = agent?.defaultModelId;

  return (
    <section
      aria-label="Configuration"
      className="rounded-xl border border-border bg-card"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4.5 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[13.5px] font-semibold">Configuration</h2>
          {task.archivedAt ? <Badge variant="outline">Archived</Badge> : null}
        </div>
        <Button asChild size="sm" variant="outline">
          <Link to={taskEditHref(task.id)}>
            {canEdit ? (
              <Pencil className="size-3.5" aria-hidden />
            ) : (
              <Eye className="size-3.5" aria-hidden />
            )}
            {canEdit ? "Edit" : "View"}
          </Link>
        </Button>
      </div>

      <dl className="flex flex-col gap-4 px-4.5 py-4">
        <Field label="Goal">
          <p className="line-clamp-6 whitespace-pre-wrap" title={task.goal}>
            {task.goal}
          </p>
        </Field>
        <Field label="Trigger">
          {formatScheduleTrigger(task.trigger)}
          {task.scheduleFailedAt ? (
            <span className="mt-1 block text-xs text-destructive">
              Scheduler stopped
              {task.scheduleError ? `: ${task.scheduleError}` : ""}
            </span>
          ) : null}
        </Field>
        <Field label="Agent">
          <Link
            to={`${AGENTS_PATH}/${encodeURIComponent(task.assignee)}`}
            className="inline-flex max-w-full items-center gap-2 hover:underline"
          >
            <AgentAvatar
              emoji={agent?.emoji}
              initials={agentInitials(agentLabel)}
            />
            <span className="truncate">{agentLabel}</span>
          </Link>
        </Field>
        <Field label="Model">
          {task.modelId ? (
            <span className="font-mono text-xs break-all">{task.modelId}</span>
          ) : (
            <span className="text-muted-foreground">
              Agent default
              {defaultModel ? (
                <>
                  {" · "}
                  <span className="font-mono text-xs break-all">
                    {defaultModel}
                  </span>
                </>
              ) : null}
            </span>
          )}
        </Field>
        <Field label="Limits">
          <span className="tabular-nums">
            {limits.max_iterations === null
              ? "No iteration limit"
              : `${limits.max_iterations} iterations`}
            {" · "}
            {limits.timeout_seconds === null
              ? "no timeout"
              : `${formatTimeoutLimit(limits.timeout_seconds)} timeout`}
          </span>
        </Field>
      </dl>
    </section>
  );
}
