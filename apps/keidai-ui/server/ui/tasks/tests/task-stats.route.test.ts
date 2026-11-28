import assert from "node:assert/strict";
import {
  createServer as createHttpServer,
  type IncomingMessage,
  type Server,
} from "node:http";
import { after, before, describe, it } from "node:test";
import { OPERATOR_OWNER_HEADER, OPERATOR_ROLE_HEADER } from "@keidai/shared";
import { createServer } from "../../../create-server.js";
import {
  sealOperatorSession,
  serializeSessionCookie,
} from "../../../auth/session.js";
import type { OperatorAuthConfig } from "../../../auth/types.js";

function authConfig(): OperatorAuthConfig {
  return {
    googleClientId: "test-client-id",
    googleClientSecret: "test-client-secret",
    redirectUri: "http://127.0.0.1/auth/callback",
    sessionSecret: "test-session-secret-at-least-32-chars!!",
    operators: [
      {
        owner_id: "ada",
        google_sub: "sub-ada",
        google_email: "ada@example.com",
      },
    ],
    cookieSecure: false,
  };
}

async function listen(server: Server): Promise<string> {
  await new Promise<void>((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve()),
  );
  const address = server.address();
  assert(address && typeof address === "object");
  return `http://127.0.0.1:${address.port}`;
}

async function close(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
}

describe("GET /api/ui/tasks/:taskId/stats", () => {
  const config = authConfig();
  let shaidenSeen: IncomingMessage | undefined;
  let shaidenStatus = 200;
  let shaiden: Server;
  let fuda: Server;
  let app: Awaited<ReturnType<typeof createServer>>;
  let base = "";
  let cookie = "";

  before(async () => {
    shaiden = createHttpServer((req, res) => {
      shaidenSeen = req;
      if (shaidenStatus !== 200) {
        res.writeHead(shaidenStatus).end();
        return;
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          taskId: "task-1",
          attemptCount: 3,
          byAgentModel: [{ agentId: "agent-1", modelId: "m", proportion: {} }],
        }),
      );
    });
    fuda = createHttpServer((req, res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          agents: [{ id: "agent-1", slug: "demo", name: "Demo Agent" }],
        }),
      );
    });
    const [shaidenUrl, fudaUrl] = await Promise.all([
      listen(shaiden),
      listen(fuda),
    ]);
    app = await createServer({
      auth: config,
      bffServiceToken: null,
      backends: { torii: fudaUrl, fuda: fudaUrl, shaiden: shaidenUrl },
    });
    await app.listen({ port: 0, host: "127.0.0.1" });
    const address = app.server.address();
    assert(address && typeof address === "object");
    base = `http://127.0.0.1:${address.port}`;
    const sealed = await sealOperatorSession(
      {
        googleSub: "sub-ada",
        email: "ada@example.com",
        ownerId: "ada",
        role: "member",
      },
      config,
    );
    cookie = serializeSessionCookie(sealed, config).split(";")[0]!;
  });

  after(async () => {
    await app.close();
    await Promise.all([close(shaiden), close(fuda)]);
  });

  it("rejects callers without a session", async () => {
    const response = await fetch(`${base}/api/ui/tasks/task-1/stats`);
    assert.equal(response.status, 401);
  });

  it("proxies Shaiden stats as the session operator and adds agent display data", async () => {
    shaidenStatus = 200;
    const response = await fetch(
      `${base}/api/ui/tasks/task-1/stats?window=7d&scope=all&kind=all&extra=1`,
      {
        headers: {
          cookie,
          [OPERATOR_OWNER_HEADER]: "spoofed",
          [OPERATOR_ROLE_HEADER]: "admin",
        },
      },
    );
    assert.equal(response.status, 200);
    assert.equal(
      shaidenSeen?.url,
      "/api/stats/tasks/task-1?window=7d&scope=all&kind=all",
    );
    assert.equal(shaidenSeen?.headers[OPERATOR_OWNER_HEADER], "ada");
    assert.equal(shaidenSeen?.headers[OPERATOR_ROLE_HEADER], "member");
    const body = (await response.json()) as {
      attemptCount: number;
      agentsById: Record<string, { displayName: string }>;
    };
    assert.equal(body.attemptCount, 3);
    assert.equal(body.agentsById["agent-1"]?.displayName, "Demo Agent");
  });

  it("rejects unknown filter values before calling Shaiden", async () => {
    shaidenSeen = undefined;
    const response = await fetch(
      `${base}/api/ui/tasks/task-1/stats?window=1y`,
      { headers: { cookie } },
    );
    assert.equal(response.status, 400);
    assert.equal(shaidenSeen, undefined);
  });

  it("passes a hidden or missing task through as 404", async () => {
    shaidenStatus = 404;
    const response = await fetch(`${base}/api/ui/tasks/task-1/stats`, {
      headers: { cookie },
    });
    assert.equal(response.status, 404);
  });

  it("reports other upstream failures as 502", async () => {
    shaidenStatus = 500;
    const response = await fetch(`${base}/api/ui/tasks/task-1/stats`, {
      headers: { cookie },
    });
    assert.equal(response.status, 502);
  });
});
