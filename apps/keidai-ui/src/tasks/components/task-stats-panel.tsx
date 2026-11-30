import type { StatsFilters, StatsProportion } from "@keidai/shared";
import { Badge, Spinner, cn } from "@keidai/ui";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { SegmentedFilter } from "../../agents/components/segmented-filter.js";
import { formatCompactDuration } from "../../home/utils/format-compact-duration.js";
import type { TaskStatsViewResponse } from "../../lib/api/tasks.js";
import { runDetailHref } from "../../runs/navigation.js";
import {
  MIN_RATE_SAMPLE,
  formatCost,
  formatOneDecimal,
  formatPercent,
  formatProportion,
  formatStatsSince,
  outcomeSegments,
  type OutcomeTone,
} from "../utils/format-task-stats.js";

const FAILURES_ANCHOR = "task-stats-failures";

const TONE_FILL: Record<OutcomeTone, string> = {
  success: "bg-success-fill",
  agent: "bg-error-fill",
  limit: "bg-warning-fill",
  human: "bg-chart-4",
  platform: "bg-muted-foreground",
  other: "bg-chart-2",
};

export interface TaskStatsPanelProps {
  stats: TaskStatsViewResponse | undefined;
  filters: StatsFilters;
  onFiltersChange: (filters: StatsFilters) => void;
  isLoading: boolean;
  isRefreshing?: boolean;
  error?: Error;
}

export function TaskStatsPanel({
  stats,
  filters,
  onFiltersChange,
  isLoading,
  isRefreshing = false,
  error,
}: TaskStatsPanelProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StatsFiltersBar filters={filters} onChange={onFiltersChange} />
      <StatsBody
        stats={stats}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        error={error}
      />
    </div>
  );
}

function StatsFiltersBar({
  filters,
  onChange,
}: {
  filters: StatsFilters;
  onChange: (filters: StatsFilters) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
      <FilterField label="Window">
        <SegmentedFilter
          ariaLabel="Stats window"
          value={filters.window}
          onChange={(window) => onChange({ ...filters, window })}
          options={[
            { value: "7d", label: "7d" },
            { value: "30d", label: "30d" },
            { value: "90d", label: "90d" },
            { value: "all", label: "All" },
          ]}
        />
      </FilterField>
      <FilterField label="Versions">
        <SegmentedFilter
          ariaLabel="Task and persona versions"
          value={filters.scope}
          onChange={(scope) => onChange({ ...filters, scope })}
          options={[
            { value: "current", label: "Current" },
            { value: "all", label: "Include earlier" },
          ]}
        />
      </FilterField>
      <FilterField label="Attempts">
        <SegmentedFilter
          ariaLabel="Attempt kind"
          value={filters.kind}
          onChange={(kind) => onChange({ ...filters, kind })}
          options={[
            { value: "initial", label: "Initial" },
            { value: "follow_up", label: "Follow-up" },
            { value: "all", label: "All" },
          ]}
        />
      </FilterField>
    </div>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

function StatsBody({
  stats,
  isLoading,
  isRefreshing,
  error,
}: {
  stats: TaskStatsViewResponse | undefined;
  isLoading: boolean;
  isRefreshing: boolean;
  error?: Error;
}) {
  if (error && !stats) {
    return (
      <p className="text-sm text-destructive">
        Could not load stats from Shaiden. {error.message}
      </p>
    );
  }
  if (isLoading && !stats) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner className="size-4" aria-hidden />
        Loading stats…
      </div>
    );
  }
  if (!stats) {
    return null;
  }
  if (stats.attemptCount === 0) {
    return <EmptyStats firstAttemptAt={stats.firstAttemptAt} />;
  }

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-4 transition-opacity",
        isRefreshing && "opacity-60",
      )}
      aria-busy={isRefreshing || undefined}
    >
      {stats.attemptCount < MIN_RATE_SAMPLE ? (
        <p className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs leading-normal text-muted-foreground">
          Fewer than {MIN_RATE_SAMPLE} attempts in this view, so results show as
          counts, not percentages.
        </p>
      ) : null}
      <HeadlineTiles stats={stats} />
      <OutcomeBar stats={stats} />
      <AgentModelTable stats={stats} />
      <ToolsTable stats={stats} />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <FailureReasons stats={stats} />
        <EffortAndApprovals stats={stats} />
      </div>
      {stats.firstAttemptAt ? (
        <p className="text-[11.5px] text-muted-foreground">
          Stats available since {formatStatsSince(stats.firstAttemptAt)}.
          Attempts before that were not recorded or had left the run log.
        </p>
      ) : null}
    </div>
  );
}

function EmptyStats({ firstAttemptAt }: { firstAttemptAt: string | null }) {
  return (
    <div className="rounded-xl border border-dashed border-border px-5 py-8 text-center">
      <p className="text-sm font-medium">No attempts in this view</p>
      <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-normal text-muted-foreground">
        {firstAttemptAt
          ? `Stats available since ${formatStatsSince(firstAttemptAt)}. Try a wider window, earlier versions, or all attempt kinds.`
          : "Stats appear once a run of this task reaches an outcome."}
      </p>
    </div>
  );
}

function Tile({
  label,
  children,
  footer,
}: {
  label: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-card px-3.75 py-3.5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1.5 font-display text-[22px] leading-none font-bold tracking-tight lining-nums tabular-nums">
        {children}
      </div>
      {footer ? (
        <div className="mt-1.5 text-[11.5px] text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

function ProportionValue({ proportion }: { proportion: StatsProportion }) {
  const formatted = formatProportion(proportion);
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      <span>{formatted.value}</span>
      {formatted.interval ? (
        <span className="font-mono text-[11.5px] font-normal tracking-normal text-muted-foreground">
          {formatted.interval}
        </span>
      ) : null}
    </span>
  );
}

function HeadlineTiles({ stats }: { stats: TaskStatsViewResponse }) {
  const confirmed = stats.verdict.operatorConfirmedSuccess;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile
        label="Self-reported success"
        footer={
          stats.selfReportedSuccess.rate === null
            ? "goal_met, as the agent assessed it"
            : "95% interval · as the agent assessed it"
        }
      >
        <ProportionValue proportion={stats.selfReportedSuccess} />
      </Tile>
      <Tile
        label="Operator-confirmed"
        footer={
          stats.verdict.disagreementCount > 0 ? (
            <span className="text-warning">
              {stats.verdict.disagreementCount} goal_met marked 👎
            </span>
          ) : confirmed ? (
            `${stats.verdict.withVerdict} verdicts`
          ) : (
            "Not enough verdicts yet"
          )
        }
      >
        {confirmed ? (
          <ProportionValue proportion={confirmed} />
        ) : (
          <span className="text-muted-foreground">
            {stats.verdict.withVerdict}{" "}
            <span className="text-[13px] font-medium tracking-normal">
              {stats.verdict.withVerdict === 1 ? "verdict" : "verdicts"}
            </span>
          </span>
        )}
      </Tile>
      <Tile label="Attempts">{stats.attemptCount}</Tile>
      <Tile
        label="Platform failures"
        footer={
          stats.platformFailureCount > 0 ? (
            <a
              href={`#${FAILURES_ANCHOR}`}
              className="underline-offset-2 hover:text-foreground hover:underline"
            >
              Excluded from success · details
            </a>
          ) : (
            "Excluded from success rates"
          )
        }
      >
        {stats.platformFailureCount}
      </Tile>
    </div>
  );
}

function Section({
  title,
  aside,
  children,
  id,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section
      id={id}
      aria-label={title}
      className="min-w-0 scroll-mt-4 overflow-hidden rounded-xl border border-border bg-card"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-border px-4.5 py-3">
        <h2 className="text-[13.5px] font-semibold">{title}</h2>
        {aside ? (
          <span className="text-[11.5px] text-muted-foreground">{aside}</span>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function OutcomeBar({ stats }: { stats: TaskStatsViewResponse }) {
  const segments = outcomeSegments(stats.outcomes);
  return (
    <Section title="Outcomes">
      <div className="px-4.5 py-3.5">
        <div
          className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
          aria-hidden
        >
          {segments.map((segment) => (
            <span
              key={segment.key}
              className={cn("h-full", TONE_FILL[segment.tone])}
              style={{ flexGrow: segment.count, flexBasis: 0 }}
            />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
          {segments.map((segment) => (
            <li key={segment.key} className="inline-flex items-center gap-1.5">
              <span
                className={cn("size-2 rounded-full", TONE_FILL[segment.tone])}
                aria-hidden
              />
              <span className="text-muted-foreground">{segment.label}</span>
              <span className="font-mono tabular-nums">{segment.count}</span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

const TABLE_HEAD =
  "border-b border-border px-4.5 py-2.5 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground uppercase";

function AgentModelTable({ stats }: { stats: TaskStatsViewResponse }) {
  const cols =
    "grid grid-cols-[minmax(180px,1.6fr)_48px_minmax(130px,1fr)_72px_72px_72px] gap-3";
  return (
    <Section title="Agent × model" aside="n excludes platform failures">
      <div className="overflow-x-auto">
        <div role="table" aria-label="Agent × model" className="min-w-[640px]">
          <div role="row" className={cn(cols, TABLE_HEAD)}>
            <span role="columnheader">Agent × model</span>
            <span role="columnheader" className="text-right">
              n
            </span>
            <span role="columnheader">Success (95% CI)</span>
            <span role="columnheader" className="text-right">
              p50 iters
            </span>
            <span role="columnheader" className="text-right">
              p50 time
            </span>
            <span role="columnheader" className="text-right">
              $/att
            </span>
          </div>
          {stats.byAgentModel.map((group) => {
            const agent = stats.agentsById[group.agentId];
            return (
              <div
                key={`${group.agentId}\0${group.modelId ?? ""}`}
                role="row"
                className={cn(
                  cols,
                  "items-center border-b border-border px-4.5 py-2.5 text-[12.5px] last:border-b-0",
                )}
              >
                <span
                  role="cell"
                  className="flex min-w-0 flex-wrap items-center gap-x-1.5"
                >
                  <span className="truncate">
                    {agent?.emoji ? (
                      <span aria-hidden>{agent.emoji} </span>
                    ) : null}
                    {agent?.displayName ?? (
                      <span className="font-mono text-xs">{group.agentId}</span>
                    )}
                  </span>
                  <span className="text-muted-foreground" aria-hidden>
                    ×
                  </span>
                  <span className="truncate font-mono text-xs text-muted-foreground">
                    {group.modelId ?? "model not recorded"}
                  </span>
                </span>
                <span
                  role="cell"
                  className="text-right font-mono text-xs tabular-nums"
                >
                  {group.proportion.eligible}
                </span>
                <span role="cell" className="flex items-center gap-2">
                  <ProportionValue proportion={group.proportion} />
                  {group.proportion.leading ? (
                    <Badge variant="outline" className="text-[10.5px]">
                      Leads
                    </Badge>
                  ) : null}
                </span>
                <span
                  role="cell"
                  className="text-right font-mono text-xs tabular-nums"
                >
                  {formatOneDecimal(group.iterationsP50)}
                </span>
                <span
                  role="cell"
                  className="text-right font-mono text-xs tabular-nums"
                >
                  {group.durationP50Ms === null
                    ? "—"
                    : formatCompactDuration(group.durationP50Ms)}
                </span>
                <span
                  role="cell"
                  className="text-right font-mono text-xs tabular-nums"
                >
                  {formatCost(group.costPerAttempt)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}

function ToolsTable({ stats }: { stats: TaskStatsViewResponse }) {
  const cols = "grid grid-cols-[minmax(160px,1.6fr)_88px_88px_120px] gap-3";
  return (
    <Section
      title="Tools"
      aside="Errors are a lower bound: a tool can fail in-band and still report ok"
    >
      {stats.tools.length === 0 ? (
        <p className="px-4.5 py-3.5 text-[12.5px] text-muted-foreground">
          No tool calls in these attempts.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <div role="table" aria-label="Tools" className="min-w-[480px]">
            <div role="row" className={cn(cols, TABLE_HEAD)}>
              <span role="columnheader">Tool</span>
              <span role="columnheader" className="text-right">
                Used in
              </span>
              <span role="columnheader" className="text-right">
                Calls/att
              </span>
              <span role="columnheader" className="text-right">
                Errors (≥)
              </span>
            </div>
            {stats.tools.map((tool) => (
              <div
                key={tool.toolName}
                role="row"
                className={cn(
                  cols,
                  "items-center border-b border-border px-4.5 py-2.5 text-[12.5px] last:border-b-0",
                )}
              >
                <span role="cell" className="truncate font-mono text-xs">
                  {tool.toolName}
                </span>
                <span
                  role="cell"
                  className="text-right font-mono text-xs tabular-nums"
                >
                  {tool.attemptShare === null
                    ? `${tool.attemptsUsing} of ${stats.attemptCount}`
                    : formatPercent(tool.attemptShare)}
                </span>
                <span
                  role="cell"
                  className="text-right font-mono text-xs tabular-nums"
                >
                  {formatOneDecimal(tool.callsPerAttempt)}
                </span>
                <span
                  role="cell"
                  className={cn(
                    "text-right font-mono text-xs tabular-nums",
                    tool.errors > 0 && "text-destructive",
                  )}
                >
                  {tool.errorRate === null
                    ? `${tool.errors} of ${tool.calls}`
                    : formatPercent(tool.errorRate)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Section>
  );
}

function FailureReasons({ stats }: { stats: TaskStatsViewResponse }) {
  return (
    <Section title="Top failure reasons" id={FAILURES_ANCHOR}>
      {stats.failureReasons.length === 0 ? (
        <p className="px-4.5 py-3.5 text-[12.5px] text-muted-foreground">
          No failure reasons recorded.
        </p>
      ) : (
        <ul>
          {stats.failureReasons.map((reason) => (
            <li
              key={reason.reason}
              className="flex items-start gap-3 border-b border-border px-4.5 py-2.5 last:border-b-0"
            >
              <span className="mt-0.5 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                ×{reason.count}
              </span>
              <span className="min-w-0 flex-1 text-[12.5px] leading-normal wrap-break-word">
                {reason.reason}
              </span>
              {reason.retained ? (
                <Link
                  to={runDetailHref(reason.runId)}
                  className="shrink-0 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  Open run
                </Link>
              ) : (
                <span
                  className="shrink-0 text-xs text-muted-foreground"
                  title="This run is past run-log retention"
                >
                  Run log expired
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function MetricRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border px-4.5 py-2.5 text-[12.5px] last:border-b-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-mono text-xs tabular-nums">{value}</dd>
    </div>
  );
}

function capLabel(
  limit: TaskStatsViewResponse["iterations"],
  format: (value: number) => string,
): string {
  if (!limit) {
    return "No limit";
  }
  const p50 = limit.p50 === null ? "—" : format(limit.p50);
  const p90 = limit.p90 === null ? "—" : format(limit.p90);
  const capped =
    limit.cappedShare === null
      ? ""
      : ` · ${formatPercent(limit.cappedShare)} hit cap`;
  return `p50 ${p50} · p90 ${p90}${capped}`;
}

function EffortAndApprovals({ stats }: { stats: TaskStatsViewResponse }) {
  const { approvals, usage, duration } = stats;
  return (
    <Section title="Effort and approvals">
      <dl>
        <MetricRow
          label="Iterations"
          value={capLabel(stats.iterations, formatOneDecimal)}
        />
        <MetricRow
          label="Time vs timeout"
          value={capLabel(stats.timeouts, (seconds) =>
            formatCompactDuration(seconds * 1000),
          )}
        />
        <MetricRow
          label="Active time"
          value={`p50 ${duration.p50 === null ? "—" : formatCompactDuration(duration.p50)} · p90 ${duration.p90 === null ? "—" : formatCompactDuration(duration.p90)}`}
        />
        <MetricRow
          label="Approvals per attempt"
          value={formatOneDecimal(approvals.perAttempt)}
        />
        <MetricRow
          label="Approvals rejected"
          value={
            approvals.rejectionRate === null
              ? "—"
              : formatPercent(approvals.rejectionRate)
          }
        />
        <MetricRow
          label="Cost per attempt"
          value={
            usage.attemptsWithCost === 0
              ? "Not recorded"
              : `${formatCost(usage.costPerAttempt)} · from ${usage.attemptsWithCost}`
          }
        />
      </dl>
    </Section>
  );
}
