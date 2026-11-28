import type { StatsOutcomeCount, StatsProportion } from "@keidai/shared";

/** Shaiden publishes a rate only from this many attempts; below it, show counts. */
export const MIN_RATE_SAMPLE = 10;

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export interface FormattedProportion {
  /** "71%" at n ≥ 10, "3 of 5" below, "—" with no attempts. */
  value: string;
  /** "59–88%" when the API sent an interval. */
  interval: string | null;
  isCount: boolean;
}

/** Renders the API's proportion as given. Never computes a rate the API withheld. */
export function formatProportion(
  proportion: StatsProportion,
): FormattedProportion {
  if (proportion.eligible === 0) {
    return { value: "—", interval: null, isCount: true };
  }
  if (proportion.rate === null) {
    return {
      value: `${proportion.successes} of ${proportion.eligible}`,
      interval: null,
      isCount: true,
    };
  }
  const interval =
    proportion.low !== null && proportion.high !== null
      ? `${Math.round(proportion.low * 100)}–${Math.round(proportion.high * 100)}%`
      : null;
  return { value: formatPercent(proportion.rate), interval, isCount: false };
}

export function formatCost(usd: number | null): string {
  if (usd === null) {
    return "—";
  }
  if (usd === 0) {
    return "$0";
  }
  if (usd < 1) {
    return `$${Number(usd.toPrecision(2))}`;
  }
  return `$${usd.toFixed(2)}`;
}

/** Medians and per-attempt averages: "3", "2.4", or "—". */
export function formatOneDecimal(value: number | null): string {
  if (value === null) {
    return "—";
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export type OutcomeTone =
  | "success"
  | "agent"
  | "limit"
  | "human"
  | "platform"
  | "other";

export interface OutcomeSegment {
  key: string;
  label: string;
  tone: OutcomeTone;
  count: number;
}

const OUTCOME_LABELS: Record<string, string> = {
  goal_met: "Goal met",
  failed: "Failed",
  iteration_exhausted: "Iteration cap",
  timeout: "Timeout",
  human_reject: "Human reject",
  stopped: "Stopped",
};

const CLASS_SEGMENTS: Record<string, { label: string; tone: OutcomeTone }> = {
  agent: { label: "Agent gave up", tone: "agent" },
  limit: { label: "Hit a limit", tone: "limit" },
  human: { label: "Human", tone: "human" },
  platform: { label: "Platform", tone: "platform" },
};

/**
 * Groups outcome counts into the bar's segments. Failures split by class;
 * outcomes recorded before the class existed keep their outcome name.
 */
export function outcomeSegments(
  outcomes: readonly StatsOutcomeCount[],
): OutcomeSegment[] {
  const segments = new Map<string, OutcomeSegment>();
  for (const entry of outcomes) {
    let key: string;
    let label: string;
    let tone: OutcomeTone;
    if (entry.outcome === "goal_met") {
      key = "goal_met";
      label = OUTCOME_LABELS.goal_met!;
      tone = "success";
    } else if (entry.failureClass && CLASS_SEGMENTS[entry.failureClass]) {
      key = `class:${entry.failureClass}`;
      ({ label, tone } = CLASS_SEGMENTS[entry.failureClass]!);
    } else {
      key = `outcome:${entry.outcome}`;
      label = OUTCOME_LABELS[entry.outcome] ?? entry.outcome;
      tone = "other";
    }
    const current = segments.get(key) ?? { key, label, tone, count: 0 };
    current.count += entry.count;
    segments.set(key, current);
  }
  return [...segments.values()].sort((left, right) => {
    if (left.tone === "success") {
      return -1;
    }
    if (right.tone === "success") {
      return 1;
    }
    return right.count - left.count;
  });
}

export function formatStatsSince(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
