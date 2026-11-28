import { expect, test } from "@playwright/test";
import type { SavedTask } from "@keidai/shared";
import type { ManagementAgent } from "../src/lib/api/agents.js";
import { taskStatsFixture } from "./fixtures/task-stats.js";
import { mockToriiConfig } from "./helpers/mock-torii.js";

const agent: ManagementAgent = {
  id: "shaiden-newsletter-01",
  slug: "shaiden-newsletter-01",
  name: "Shaiden Newsletter",
  ownerId: "owner-a",
  groups: [],
  persona: "Compose and send the weekly status newsletter.",
  currentPersonaVersion: 1,
  createdAt: "2026-07-01T00:00:00.000Z",
  updatedAt: "2026-07-01T00:00:00.000Z",
};

const savedTask: SavedTask = {
  id: "task-saved-1",
  goal: "Compose weekly status report",
  trigger: { type: "now" },
  assignee: agent.id,
  createdAt: "2026-07-13T12:00:00.000Z",
  updatedAt: "2026-07-13T12:00:00.000Z",
};

test.describe("Task detail stats", () => {
  test("opens on stats, reloads on filter change, links retained runs, and edits from the config card", async ({
    page,
  }) => {
    await mockToriiConfig(page, {
      fudaAgents: [agent],
      tasks: { tasks: [savedTask] },
    });
    const requested: string[] = [];
    await page.route(/\/api\/ui\/tasks\/[^/]+\/stats/, async (route) => {
      requested.push(new URL(route.request().url()).search);
      await route.fulfill({ json: taskStatsFixture });
    });

    await page.goto(`/tasks/${savedTask.id}`);
    const config = page.getByRole("region", { name: "Configuration" });
    await expect(config.getByText(savedTask.goal)).toBeVisible();

    await expect(page.getByText("Self-reported success")).toBeVisible();
    await expect(page.getByText("73%")).toBeVisible();
    const agentModel = page.getByRole("region", { name: "Agent × model" });
    await expect(
      agentModel.getByText("deepseek/deepseek-v4-flash"),
    ).toBeVisible();
    await expect(
      agentModel.getByText("Shaiden Newsletter").first(),
    ).toBeVisible();

    const failures = page.getByRole("region", { name: "Top failure reasons" });
    await expect(
      failures.getByRole("link", { name: "Open run" }),
    ).toHaveAttribute("href", "/runs/run-saved-1");
    await expect(failures.getByText("Run log expired")).toBeVisible();

    await page.getByRole("radio", { name: "90d" }).click();
    await expect
      .poll(() => requested.at(-1))
      .toBe("?window=90d&scope=current&kind=initial");

    await config.getByRole("link", { name: "Edit" }).click();
    await expect(page).toHaveURL(`/tasks/${savedTask.id}/edit`);
    await expect(
      page.getByPlaceholder(/describe what "done" looks like/i),
    ).toHaveValue(savedTask.goal);
  });
});
