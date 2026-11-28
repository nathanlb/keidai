import type { StatsFilters } from "@keidai/shared";
import useSWR from "swr";
import { fetchTaskStats } from "../../lib/api/tasks.js";

export const TASK_STATS_KEY = "task-stats";

const swrOptions = {
  onError: () => undefined,
  keepPreviousData: true,
} as const;

export function useFetchTaskStats(taskId: string, filters: StatsFilters) {
  const { data, error, isLoading, isValidating } = useSWR(
    [TASK_STATS_KEY, taskId, filters.window, filters.scope, filters.kind],
    () => fetchTaskStats(taskId, filters),
    swrOptions,
  );
  return {
    data,
    error: error as Error | undefined,
    isLoading,
    isValidating,
  };
}
