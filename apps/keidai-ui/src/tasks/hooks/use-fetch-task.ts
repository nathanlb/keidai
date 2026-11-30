import useSWR from "swr";
import { fetchTask } from "../../lib/api/tasks.js";

export const TASK_KEY = "task";

export function taskKey(taskId: string): readonly [string, string] {
  return [TASK_KEY, taskId];
}

const swrOptions = { onError: () => undefined } as const;

export function useFetchTask(taskId: string) {
  const { data, error, isLoading } = useSWR(
    taskKey(taskId),
    () => fetchTask(taskId),
    swrOptions,
  );
  return {
    task: data?.task,
    error: error as Error | undefined,
    isLoading,
  };
}
