import type { TaskStatsViewResponse } from "../../src/lib/api/tasks.js";

function rate(successes: number, eligible: number, low: number, high: number) {
  return {
    successes,
    eligible,
    rate: successes / eligible,
    low,
    high,
    leading: false,
  };
}

export const taskStatsFixture: TaskStatsViewResponse = {
  taskId: "task-saved-1",
  filters: { window: "30d", scope: "current", kind: "initial" },
  firstAttemptAt: "2026-09-02T12:00:00.000Z",
  attemptCount: 42,
  platformFailureCount: 2,
  selfReportedSuccess: rate(29, 40, 0.57, 0.83),
  outcomes: [
    { outcome: "goal_met", failureClass: null, count: 29 },
    { outcome: "failed", failureClass: "agent", count: 7 },
    { outcome: "failed", failureClass: "platform", count: 2 },
    { outcome: "iteration_exhausted", failureClass: "limit", count: 2 },
    { outcome: "human_reject", failureClass: "human", count: 2 },
  ],
  byAgentModel: [
    {
      agentId: "shaiden-newsletter-01",
      modelId: "deepseek/deepseek-v4-flash",
      proportion: rate(23, 30, 0.59, 0.88),
      iterationsP50: 3,
      durationP50Ms: 18_000,
      costPerAttempt: 0.004,
    },
    {
      agentId: "shaiden-newsletter-01",
      modelId: "google/gemini-2.5-flash",
      proportion: rate(6, 10, 0.31, 0.83),
      iterationsP50: 5,
      durationP50Ms: 31_000,
      costPerAttempt: 0.006,
    },
  ],
  failureReasons: [
    {
      reason: "no network in sandbox: could not reach api.bankofcanada.ca",
      count: 5,
      runId: "run-saved-1",
      retained: true,
    },
    {
      reason: "model call failed: No endpoints found that support tool use.",
      count: 2,
      runId: "run-expired",
      retained: false,
    },
  ],
  tools: [
    {
      toolName: "execute_python",
      attemptsUsing: 37,
      calls: 101,
      errors: 4,
      attemptShare: 0.88,
      callsPerAttempt: 2.4,
      errorRate: 0.04,
    },
    {
      toolName: "notion.notion-search",
      attemptsUsing: 9,
      calls: 27,
      errors: 0,
      attemptShare: 0.21,
      callsPerAttempt: 0.6,
      errorRate: 0,
    },
  ],
  iterations: {
    limitedAttempts: 42,
    p50: 3,
    p90: 7,
    cappedShare: 0.05,
  },
  timeouts: null,
  duration: { p50: 19_000, p90: 52_000 },
  approvals: { perAttempt: 0.4, rejectionRate: 0.06, operatorWaitMs: null },
  usage: {
    attemptsWithTokens: 40,
    attemptsWithCost: 40,
    inputTokensPerAttempt: 5100,
    outputTokensPerAttempt: 640,
    costPerAttempt: 0.0045,
  },
  verdict: {
    withVerdict: 14,
    coverage: 0.33,
    operatorConfirmedSuccess: rate(9, 14, 0.39, 0.84),
    disagreementCount: 1,
  },
  agentsById: {
    "shaiden-newsletter-01": {
      id: "shaiden-newsletter-01",
      name: "Shaiden Newsletter",
      slug: "shaiden-newsletter-01",
      displayName: "Shaiden Newsletter",
      initials: "SN",
      emoji: null,
    },
  },
};
