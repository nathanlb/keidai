import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { TaskStatsResponse } from "@keidai/shared";
import { buildTaskStatsResponse } from "../build-task-stats-response.js";
import { taskStatsUpstreamPath } from "../task-stats.route.js";

function stats(agentIds: string[]): TaskStatsResponse {
  return {
    taskId: "task-1",
    filters: { window: "30d", scope: "current", kind: "initial" },
    firstAttemptAt: null,
    attemptCount: 0,
    platformFailureCount: 0,
    selfReportedSuccess: {
      successes: 0,
      eligible: 0,
      rate: null,
      low: null,
      high: null,
      leading: false,
    },
    outcomes: [],
    byAgentModel: agentIds.map((agentId) => ({
      agentId,
      modelId: null,
      proportion: {
        successes: 0,
        eligible: 0,
        rate: null,
        low: null,
        high: null,
        leading: false,
      },
      iterationsP50: null,
      durationP50Ms: null,
      costPerAttempt: null,
    })),
    failureReasons: [],
    tools: [],
    iterations: null,
    timeouts: null,
    duration: { p50: null, p90: null },
    approvals: { perAttempt: null, rejectionRate: null, operatorWaitMs: null },
    usage: {
      attemptsWithTokens: 0,
      attemptsWithCost: 0,
      inputTokensPerAttempt: null,
      outputTokensPerAttempt: null,
      costPerAttempt: null,
    },
    verdict: {
      withVerdict: 0,
      coverage: null,
      operatorConfirmedSuccess: null,
      disagreementCount: 0,
    },
  };
}

describe("buildTaskStatsResponse", () => {
  it("adds display data only for agents in the agent × model table", () => {
    const response = buildTaskStatsResponse(stats(["agent-1"]), [
      { id: "agent-1", slug: "test-agent", name: "Test Agent", emoji: "🤖" },
      { id: "agent-2", slug: "other", name: "Other" },
    ]);
    assert.deepEqual(Object.keys(response.agentsById), ["agent-1"]);
    assert.equal(response.agentsById["agent-1"]?.displayName, "Test Agent");
    assert.equal(response.agentsById["agent-1"]?.emoji, "🤖");
    assert.equal(response.byAgentModel.length, 1);
  });

  it("leaves agents Fuda no longer returns out of the map", () => {
    const response = buildTaskStatsResponse(stats(["gone"]), []);
    assert.deepEqual(response.agentsById, {});
  });
});

describe("taskStatsUpstreamPath", () => {
  it("forwards only known filters", () => {
    assert.equal(
      taskStatsUpstreamPath("task/1", { window: "7d", kind: "all" }),
      "/api/stats/tasks/task%2F1?window=7d&kind=all",
    );
    assert.equal(
      taskStatsUpstreamPath("task-1", {}),
      "/api/stats/tasks/task-1",
    );
  });

  it("rejects unknown filter values", () => {
    assert.equal(taskStatsUpstreamPath("task-1", { window: "1y" }), null);
    assert.equal(taskStatsUpstreamPath("task-1", { scope: "x" }), null);
  });
});
