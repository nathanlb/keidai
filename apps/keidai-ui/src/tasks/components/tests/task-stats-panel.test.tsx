import type { StatsFilters, StatsProportion } from "@keidai/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { TaskStatsViewResponse } from "../../../lib/api/tasks.js";
import { TaskStatsPanel } from "../task-stats-panel.js";

const filters: StatsFilters = {
  window: "30d",
  scope: "current",
  kind: "initial",
};

function proportion(overrides: Partial<StatsProportion> = {}): StatsProportion {
  return {
    successes: 0,
    eligible: 0,
    rate: null,
    low: null,
    high: null,
    leading: false,
    ...overrides,
  };
}

function stats(
  overrides: Partial<TaskStatsViewResponse> = {},
): TaskStatsViewResponse {
  return {
    taskId: "task-1",
    filters,
    firstAttemptAt: "2026-09-01T12:00:00.000Z",
    attemptCount: 0,
    platformFailureCount: 0,
    selfReportedSuccess: proportion(),
    outcomes: [],
    byAgentModel: [],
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
    agentsById: {},
    ...overrides,
  };
}

function renderPanel(
  data: TaskStatsViewResponse | undefined,
  props: Partial<Parameters<typeof TaskStatsPanel>[0]> = {},
) {
  const onFiltersChange = vi.fn();
  render(
    <MemoryRouter>
      <TaskStatsPanel
        stats={data}
        filters={filters}
        onFiltersChange={onFiltersChange}
        isLoading={false}
        {...props}
      />
    </MemoryRouter>,
  );
  return { onFiltersChange };
}

describe("TaskStatsPanel", () => {
  it("explains when stats start if the view has no attempts", () => {
    renderPanel(stats());
    expect(screen.getByText("No attempts in this view")).toBeInTheDocument();
    expect(
      screen.getByText(/Stats available since Sep 1, 2026/),
    ).toBeInTheDocument();
  });

  it("says stats will appear when the task has never reached an outcome", () => {
    renderPanel(stats({ firstAttemptAt: null }));
    expect(
      screen.getByText(
        /Stats appear once a run of this task reaches an outcome/,
      ),
    ).toBeInTheDocument();
  });

  it("shows counts, never percentages, below 10 attempts", () => {
    renderPanel(
      stats({
        attemptCount: 5,
        selfReportedSuccess: proportion({ successes: 3, eligible: 5 }),
        outcomes: [
          { outcome: "goal_met", failureClass: null, count: 3 },
          { outcome: "failed", failureClass: "agent", count: 2 },
        ],
        byAgentModel: [
          {
            agentId: "agent-1",
            modelId: "deepseek/deepseek-v4",
            proportion: proportion({ successes: 3, eligible: 5 }),
            iterationsP50: 3,
            durationP50Ms: 18_000,
            costPerAttempt: 0.004,
          },
        ],
        tools: [
          {
            toolName: "execute_python",
            attemptsUsing: 4,
            calls: 9,
            errors: 1,
            attemptShare: null,
            callsPerAttempt: 1.8,
            errorRate: null,
          },
        ],
        agentsById: {
          "agent-1": {
            id: "agent-1",
            name: "Test Agent",
            slug: "test-agent",
            displayName: "Test Agent",
            initials: "TA",
            emoji: null,
          },
        },
      }),
    );

    expect(screen.getByText(/Fewer than 10 attempts/)).toBeInTheDocument();
    const success = screen.getByText("Self-reported success").parentElement!;
    expect(within(success).getByText("3 of 5")).toBeInTheDocument();

    const agentModel = screen.getByRole("region", { name: "Agent × model" });
    expect(within(agentModel).getByText("Test Agent")).toBeInTheDocument();
    expect(within(agentModel).getByText("3 of 5")).toBeInTheDocument();
    expect(within(agentModel).queryByText("Leads")).not.toBeInTheDocument();
    expect(within(agentModel).getByText("18s")).toBeInTheDocument();
    expect(within(agentModel).getByText("$0.004")).toBeInTheDocument();

    const tools = screen.getByRole("region", { name: "Tools" });
    expect(within(tools).getByText("4 of 5")).toBeInTheDocument();
    expect(within(tools).getByText("1 of 9")).toBeInTheDocument();
    expect(within(tools).queryByText(/%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^\d+%$/)).not.toBeInTheDocument();
  });

  it("shows the API's rate, interval and leading badge at 10+ attempts", () => {
    renderPanel(
      stats({
        attemptCount: 42,
        selfReportedSuccess: proportion({
          successes: 30,
          eligible: 40,
          rate: 0.75,
          low: 0.6,
          high: 0.86,
        }),
        byAgentModel: [
          {
            agentId: "agent-1",
            modelId: "m",
            proportion: proportion({
              successes: 28,
              eligible: 30,
              rate: 0.93,
              low: 0.79,
              high: 0.98,
              leading: true,
            }),
            iterationsP50: 3,
            durationP50Ms: 1000,
            costPerAttempt: null,
          },
        ],
      }),
    );
    expect(
      screen.queryByText(/Fewer than 10 attempts/),
    ).not.toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByText("60–86%")).toBeInTheDocument();
    expect(screen.getByText("Leads")).toBeInTheDocument();
  });

  it("links retained runs and marks expired ones", () => {
    renderPanel(
      stats({
        attemptCount: 3,
        failureReasons: [
          {
            reason: "no network in sandbox",
            count: 2,
            runId: "run-1",
            retained: true,
          },
          {
            reason: "model call failed",
            count: 1,
            runId: "run-old",
            retained: false,
          },
        ],
      }),
    );
    const failures = screen.getByRole("region", {
      name: "Top failure reasons",
    });
    expect(
      within(failures).getByRole("link", { name: "Open run" }),
    ).toHaveAttribute("href", "/runs/run-1");
    expect(within(failures).getByText("Run log expired")).toBeInTheDocument();
  });

  it("marks iteration and timeout caps as no limit when no attempt had one", () => {
    renderPanel(stats({ attemptCount: 2 }));
    const effort = screen.getByRole("region", { name: "Effort and approvals" });
    expect(within(effort).getAllByText("No limit")).toHaveLength(2);
  });

  it("reports filter changes", async () => {
    const user = userEvent.setup();
    const { onFiltersChange } = renderPanel(stats(), {
      filters: { ...filters, window: "all" },
    });
    await user.click(screen.getByRole("radio", { name: "Follow-up" }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      window: "all",
      scope: "current",
      kind: "follow_up",
    });
  });
});
