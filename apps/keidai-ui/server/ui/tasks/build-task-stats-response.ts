import type { TaskStatsResponse } from "@keidai/shared";
import { toRunAssigneeDisplay } from "../runs/build-runs-visibility-response.js";
import type {
  FudaManagementAgent,
  RunAssigneeDisplay,
} from "../runs/runs-visibility.dto.js";
import type { TaskStatsViewResponse } from "./task-stats.dto.js";

/**
 * Adds display data for the agents Shaiden grouped by. Agents Fuda no longer
 * returns (deleted, or outside the operator's scope) are left out, and the UI
 * falls back to the raw id.
 */
export function buildTaskStatsResponse(
  stats: TaskStatsResponse,
  agents: readonly FudaManagementAgent[],
): TaskStatsViewResponse {
  const referenced = new Set(stats.byAgentModel.map((row) => row.agentId));
  const agentsById: Record<string, RunAssigneeDisplay> = {};
  for (const agent of agents) {
    if (referenced.has(agent.id)) {
      agentsById[agent.id] = toRunAssigneeDisplay(agent);
    }
  }
  return { ...stats, agentsById };
}
