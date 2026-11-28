import { Button } from "@keidai/ui";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Link } from "react-router";
import { useFetchAgents } from "../lib/hooks/use-fetch-agents.js";
import { useActingOwner } from "../shell/hooks/use-acting-owner.js";
import {
  canRunOwnAgent,
  knownOperator,
} from "../shell/utils/operator-permissions.js";
import { TaskConfigCard } from "./components/task-config-card.js";
import { useFetchTask } from "./hooks/use-fetch-task.js";
import { TASKS_PATH } from "./navigation.js";
import { TaskStatsDashboard } from "./task-stats-dashboard.js";

/** Opening a task: its stats dashboard, with the read-only definition beside it. */
export function TaskDetailView({ taskId }: { taskId: string }) {
  const { task, error, isLoading } = useFetchTask(taskId);
  const { data: agentsData } = useFetchAgents();
  const { owner } = useActingOwner();
  const operator = knownOperator(owner);

  const agent = task
    ? agentsData?.agents.find((candidate) => candidate.id === task.assignee)
    : undefined;
  const canEdit =
    Boolean(task) &&
    !task?.archivedAt &&
    canRunOwnAgent(operator, agent?.ownerId);

  return (
    <>
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="mb-3 -ml-2 text-muted-foreground"
      >
        <Link to={TASKS_PATH}>
          <ArrowLeft className="size-3.5" aria-hidden />
          All tasks
        </Link>
      </Button>

      <h1
        className="line-clamp-2 font-display text-heading-page font-bold tracking-tight"
        title={task?.goal}
      >
        {task?.goal ?? "Task"}
      </h1>
      <p className="mt-0.5 mb-5 text-[13.5px] text-muted-foreground">
        How this task's attempts have gone, by agent and model. Success is
        self-reported by the agent unless marked operator-confirmed.
      </p>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <aside className="lg:sticky lg:top-4 lg:col-start-2 lg:row-start-1">
          {task ? (
            <TaskConfigCard task={task} agent={agent} canEdit={canEdit} />
          ) : error ? (
            <p className="rounded-xl border border-border bg-card p-4.5 text-sm text-destructive">
              {error.message || "Failed to load task"}
            </p>
          ) : isLoading ? (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-4.5 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Loading task…
            </div>
          ) : null}
        </aside>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <TaskStatsDashboard taskId={taskId} />
        </div>
      </div>
    </>
  );
}
