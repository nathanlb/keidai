import type { StatsFilters } from "@keidai/shared";
import { useState } from "react";
import { TaskStatsPanel } from "./components/task-stats-panel.js";
import { useFetchTaskStats } from "./hooks/use-fetch-task-stats.js";

const DEFAULT_FILTERS: StatsFilters = {
  window: "30d",
  scope: "current",
  kind: "initial",
};

export function TaskStatsDashboard({ taskId }: { taskId: string }) {
  const [filters, setFilters] = useState<StatsFilters>(DEFAULT_FILTERS);
  const { data, error, isLoading, isValidating } = useFetchTaskStats(
    taskId,
    filters,
  );
  return (
    <TaskStatsPanel
      stats={data}
      filters={filters}
      onFiltersChange={setFilters}
      isLoading={isLoading}
      isRefreshing={isValidating && Boolean(data)}
      error={error}
    />
  );
}
