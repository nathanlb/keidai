import type { TaskStatsResponse } from "@keidai/shared";
import type { RunAssigneeDisplay } from "../runs/runs-visibility.dto.js";

export const TASK_STATS_WINDOWS = ["7d", "30d", "90d", "all"] as const;
export const TASK_STATS_SCOPES = ["current", "all"] as const;
export const TASK_STATS_KINDS = ["initial", "follow_up", "all"] as const;

/** Shaiden task stats plus Fuda display data for each agent in the table. */
export interface TaskStatsViewResponse extends TaskStatsResponse {
  agentsById: Record<string, RunAssigneeDisplay>;
}
