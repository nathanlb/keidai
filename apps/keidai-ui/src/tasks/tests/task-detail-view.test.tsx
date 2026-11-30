import { render, screen, within } from "@testing-library/react";
import type { SavedTask } from "@keidai/shared";
import { MemoryRouter } from "react-router";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ManagementAgent } from "../../lib/api/agents.js";
import * as shaidenClient from "../../lib/api/tasks.js";
import { TaskDetailView } from "../task-detail-view.js";

const agent: ManagementAgent = {
  id: "shaiden-newsletter-01",
  slug: "shaiden",
  name: "Newsletter Writer",
  ownerId: "nathanlb",
  groups: [],
  persona: "You draft the weekly engineering newsletter.",
  currentPersonaVersion: 1,
  defaultModelId: "google/gemini-2.5-flash",
  createdAt: "2026-06-02T00:00:00.000Z",
  updatedAt: "2026-06-02T00:00:00.000Z",
};

const savedTask: SavedTask = {
  id: "task-saved-1",
  goal: "Compose weekly status report",
  trigger: { type: "now" },
  assignee: agent.id,
  limits: { max_iterations: 40, timeout_seconds: null },
  createdAt: "2026-07-13T12:00:00.000Z",
  updatedAt: "2026-07-13T12:00:00.000Z",
};

vi.mock("../../lib/api/tasks.js", () => ({
  fetchTask: vi.fn(),
}));

vi.mock("../hooks/use-fetch-task-stats.js", () => ({
  useFetchTaskStats: () => ({
    data: undefined,
    error: undefined,
    isLoading: true,
    isValidating: true,
  }),
}));

vi.mock("../../lib/hooks/use-fetch-agents.js", () => ({
  useFetchAgents: () => ({
    data: { agents: [agent] },
    error: undefined,
    isLoading: false,
  }),
}));

vi.mock("../../shell/hooks/use-acting-owner.js", () => ({
  useActingOwner: () => ({
    owner: { ownerId: "nathanlb", displayName: "nathanlb", initials: "NL" },
    isLoading: false,
  }),
}));

function renderDetail() {
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <TaskDetailView taskId={savedTask.id} />
      </MemoryRouter>
    </SWRConfig>,
  );
}

describe("TaskDetailView", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("opens on stats with the read-only configuration beside them", async () => {
    vi.mocked(shaidenClient.fetchTask).mockResolvedValue({ task: savedTask });
    renderDetail();

    expect(screen.getByText("Loading stats…")).toBeInTheDocument();
    const card = await screen.findByRole("region", { name: "Configuration" });
    expect(within(card).getByText(savedTask.goal)).toBeInTheDocument();
    expect(within(card).getByText("On demand")).toBeInTheDocument();
    expect(within(card).getByText("Newsletter Writer")).toBeInTheDocument();
    expect(
      within(card).getByText("google/gemini-2.5-flash"),
    ).toBeInTheDocument();
    expect(
      within(card).getByText("40 iterations · no timeout"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(within(card).getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      `/tasks/${savedTask.id}/edit`,
    );
  });

  it("offers view instead of edit for an archived task", async () => {
    vi.mocked(shaidenClient.fetchTask).mockResolvedValue({
      task: { ...savedTask, archivedAt: "2026-07-14T12:00:00.000Z" },
    });
    renderDetail();

    const card = await screen.findByRole("region", { name: "Configuration" });
    expect(within(card).getByText("Archived")).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: "View" })).toHaveAttribute(
      "href",
      `/tasks/${savedTask.id}/edit`,
    );
  });
});
