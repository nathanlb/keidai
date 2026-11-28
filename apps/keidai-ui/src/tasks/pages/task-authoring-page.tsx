import { useCallback } from "react";
import { useParams, useSearchParams } from "react-router";
import type { TaskDetailTab } from "../components/task-detail-tabs.js";
import { TASK_ASSIGNEE_PARAM, TASK_TAB_PARAM } from "../navigation.js";
import { TaskAuthoringView } from "../task-authoring-view.js";

function parseTab(value: string | null): TaskDetailTab {
  return value === "stats" ? "stats" : "config";
}

export function TaskAuthoringPage() {
  const { taskId } = useParams<{ taskId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultAssignee = searchParams.get(TASK_ASSIGNEE_PARAM) ?? undefined;
  const tab = parseTab(searchParams.get(TASK_TAB_PARAM));

  const setTab = useCallback(
    (next: TaskDetailTab) => {
      setSearchParams(
        (current) => {
          const params = new URLSearchParams(current);
          if (next === "config") {
            params.delete(TASK_TAB_PARAM);
          } else {
            params.set(TASK_TAB_PARAM, next);
          }
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  return (
    <TaskAuthoringView
      taskId={taskId}
      defaultAssignee={defaultAssignee}
      tab={tab}
      onTabChange={setTab}
    />
  );
}
