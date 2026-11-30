import type { TaskStatsResponse } from "@keidai/shared";
import type { FastifyInstance } from "fastify";
import type { OperatorApiBackends } from "../../create-server.js";
import {
  fetchManagementApiJson,
  UpstreamRequestError,
} from "../../upstream/fetch-management-api.js";
import { requestOperator } from "../operator-scope.js";
import type { FudaManagementAgent } from "../runs/runs-visibility.dto.js";
import { buildTaskStatsResponse } from "./build-task-stats-response.js";
import {
  TASK_STATS_KINDS,
  TASK_STATS_SCOPES,
  TASK_STATS_WINDOWS,
  type TaskStatsViewResponse,
} from "./task-stats.dto.js";

export interface RegisterTaskStatsRouteOptions {
  backends: OperatorApiBackends;
  bffServiceToken: string | null;
}

interface TaskStatsQuery {
  window?: string;
  scope?: string;
  kind?: string;
}

/** Forwards only the known filters, so the BFF never relays arbitrary query keys. */
export function taskStatsUpstreamPath(
  taskId: string,
  query: TaskStatsQuery,
): string | null {
  const params = new URLSearchParams();
  const checks: Array<[keyof TaskStatsQuery, readonly string[]]> = [
    ["window", TASK_STATS_WINDOWS],
    ["scope", TASK_STATS_SCOPES],
    ["kind", TASK_STATS_KINDS],
  ];
  for (const [key, allowed] of checks) {
    const value = query[key];
    if (value === undefined) {
      continue;
    }
    if (!allowed.includes(value)) {
      return null;
    }
    params.set(key, value);
  }
  const serialized = params.toString();
  return `/api/stats/tasks/${encodeURIComponent(taskId)}${serialized ? `?${serialized}` : ""}`;
}

export async function registerTaskStatsRoute(
  app: FastifyInstance,
  options: RegisterTaskStatsRouteOptions,
): Promise<void> {
  const { backends, bffServiceToken } = options;

  app.get<{
    Params: { taskId: string };
    Querystring: TaskStatsQuery;
    Reply: TaskStatsViewResponse | { error: string };
  }>("/api/ui/tasks/:taskId/stats", async (request, reply) => {
    const operator = requestOperator(request);
    if (!operator) {
      return reply.code(401).send({ error: "operator required" });
    }
    const path = taskStatsUpstreamPath(request.params.taskId, request.query);
    if (!path) {
      return reply.code(400).send({ error: "invalid stats filters" });
    }

    try {
      const [stats, agentsResponse] = await Promise.all([
        fetchManagementApiJson<TaskStatsResponse>(backends.shaiden, path, {
          bffServiceToken,
          operator,
        }),
        fetchManagementApiJson<{ agents: FudaManagementAgent[] }>(
          backends.fuda,
          "/api/agents",
          { bffServiceToken, operator },
        ),
      ]);
      return buildTaskStatsResponse(stats, agentsResponse.agents);
    } catch (error) {
      if (error instanceof UpstreamRequestError) {
        if (error.upstream === backends.shaiden && error.status === 404) {
          return reply.code(404).send({ error: "task not found" });
        }
        if (error.upstream === backends.shaiden && error.status === 400) {
          return reply.code(400).send({ error: "invalid stats filters" });
        }
        return reply.code(502).send({
          error: `Failed to load task stats from ${error.upstream}`,
        });
      }
      throw error;
    }
  });
}
