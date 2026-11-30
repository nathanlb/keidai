import { Navigate, useParams } from "react-router";
import { TASKS_PATH } from "../navigation.js";
import { TaskDetailView } from "../task-detail-view.js";

export function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  if (!taskId) {
    return <Navigate to={TASKS_PATH} replace />;
  }
  return <TaskDetailView taskId={taskId} />;
}
