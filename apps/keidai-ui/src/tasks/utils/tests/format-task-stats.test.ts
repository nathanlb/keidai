import type { StatsProportion } from "@keidai/shared";
import { describe, expect, it } from "vitest";
import {
  formatCost,
  formatProportion,
  outcomeSegments,
} from "../format-task-stats.js";

function proportion(overrides: Partial<StatsProportion>): StatsProportion {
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

describe("formatProportion", () => {
  it("shows a count when the API withholds the rate", () => {
    expect(formatProportion(proportion({ successes: 3, eligible: 5 }))).toEqual(
      {
        value: "3 of 5",
        interval: null,
        isCount: true,
      },
    );
  });

  it("shows the API's rate and interval as given", () => {
    expect(
      formatProportion(
        proportion({
          successes: 23,
          eligible: 30,
          rate: 0.7667,
          low: 0.59,
          high: 0.88,
        }),
      ),
    ).toEqual({ value: "77%", interval: "59–88%", isCount: false });
  });

  it("shows a dash with no eligible attempts", () => {
    expect(formatProportion(proportion({})).value).toBe("—");
  });
});

describe("formatCost", () => {
  it("keeps two significant digits below a dollar", () => {
    expect(formatCost(0.0041234)).toBe("$0.0041");
    expect(formatCost(1.5)).toBe("$1.50");
    expect(formatCost(null)).toBe("—");
  });
});

describe("outcomeSegments", () => {
  it("splits failures by class and puts goal_met first", () => {
    const segments = outcomeSegments([
      { outcome: "failed", failureClass: "agent", count: 8 },
      { outcome: "goal_met", failureClass: null, count: 30 },
      { outcome: "iteration_exhausted", failureClass: "limit", count: 1 },
      { outcome: "timeout", failureClass: "limit", count: 1 },
      { outcome: "failed", failureClass: null, count: 2 },
    ]);
    expect(segments.map((segment) => [segment.label, segment.count])).toEqual([
      ["Goal met", 30],
      ["Agent gave up", 8],
      ["Hit a limit", 2],
      ["Failed", 2],
    ]);
  });
});
