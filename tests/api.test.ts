import { NetlifyDB } from "@netlify/database-dev";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Context } from "@netlify/functions";
import type { JoinResult, RoomView } from "../shared/types.ts";

let failAi = false;
vi.mock("../netlify/lib/ai.ts", () => ({
  generateCeremony: async (_team: string, members: { id: string; answers: unknown; votesReceived: { saved: number; better: number } }[]) => {
    if (failAi) throw new Error("model down");
    return {
      recap: "Great year.",
      awards: members
        .filter((m) => m.answers !== null || m.votesReceived.saved + m.votesReceived.better > 0)
        .map((m) => ({ id: m.id, title: `Award ${m.id.slice(0, 6)}`, citation: "Nice." })),
    };
  },
}));

const db = new NetlifyDB({ logger: () => {} });
let handler: (req: Request, ctx: Context) => Promise<Response>;

beforeAll(async () => {
  process.env.NETLIFY_DB_URL = await db.start();
  await db.applyMigrations(new URL("../netlify/database/migrations", import.meta.url).pathname);
  handler = (await import("../netlify/functions/api.ts")).default;
}, 60000);
afterAll(async () => {
  await (await import("../netlify/lib/store.ts")).closeDb();
  await db.stop();
});

const call = async <T>(method: string, path: string, token?: string, body?: unknown): Promise<{ status: number; data: T }> => {
  const res = await handler(
    new Request(`http://localhost/api/${path}`, {
      method,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    {} as Context,
  );
  return { status: res.status, data: (await res.json()) as T };
};

const answers = (saved: string, better: string) => ({
  proud: "a", bug: "b", read: "c", learned: "d", wrong: "e", saved, better, tool: "vim", meeting: "sync",
});

describe("room lifecycle", () => {
  it("runs create, join, answer, reveal with confirmation, lock and reopen", async () => {
    const host = (await call<JoinResult>("POST", "rooms", undefined, { teamName: "Team", name: "Ada" })).data;
    const code = host.room.code;
    const bo = (await call<JoinResult>("POST", `rooms/${code}/join`, undefined, { name: "Bo" })).data;
    const cy = (await call<JoinResult>("POST", `rooms/${code}/join`, undefined, { name: "Cy" })).data;
    const di = (await call<JoinResult>("POST", `rooms/${code}/join`, undefined, { name: "Di" })).data;

    expect((await call("POST", `rooms/${code}/join`, undefined, { name: "bo" })).status).toBe(409);
    expect((await call("POST", `rooms/${code}/reveal`, host.token, {})).status).toBe(400);

    expect((await call("POST", `rooms/${code}/answers`, host.token, { answers: answers("Ada", "Bo") })).status).toBe(400);
    await call("POST", `rooms/${code}/answers`, host.token, { answers: answers("Bo", "Cy") });
    await call("POST", `rooms/${code}/answers`, bo.token, { answers: answers("Ada", "Ada") });
    await call("POST", `rooms/${code}/answers`, cy.token, { answers: answers("Ada", "Bo") });

    expect((await call("POST", `rooms/${code}/reveal`, bo.token, {})).status).toBe(403);
    const warn = await call<{ needsConfirm: boolean; missing: number }>("POST", `rooms/${code}/reveal`, host.token, {});
    expect(warn.status).toBe(409);
    expect(warn.data).toMatchObject({ needsConfirm: true, missing: 1 });

    failAi = true;
    expect((await call("POST", `rooms/${code}/reveal`, host.token, { confirm: true })).status).toBe(502);
    expect((await call<RoomView>("GET", `rooms/${code}`, host.token)).data.status).toBe("open");
    failAi = false;

    const done = await call<RoomView>("POST", `rooms/${code}/reveal`, host.token, { confirm: true });
    expect(done.data.status).toBe("revealed");
    expect(done.data.awards).toHaveLength(3);
    expect(done.data.missed).toEqual(["Di"]);

    expect((await call("POST", `rooms/${code}/answers`, di.token, { answers: answers("Ada", "Bo") })).status).toBe(409);
    expect((await call("POST", `rooms/${code}/join`, undefined, { name: "Ed" })).status).toBe(409);

    const reopened = await call<RoomView>("POST", `rooms/${code}/reopen`, host.token, {});
    expect(reopened.data.status).toBe("open");
    expect(reopened.data.awards).toHaveLength(0);
  });

  it("rejects requests without a valid token", async () => {
    const host = (await call<JoinResult>("POST", "rooms", undefined, { teamName: "T", name: "A" })).data;
    expect((await call("GET", `rooms/${host.room.code}`)).status).toBe(401);
    expect((await call("GET", `rooms/${host.room.code}`, "bad")).status).toBe(401);
    expect((await call("GET", "rooms/ZZZZZ/peek")).status).toBe(404);
  });

  it("creates a sample team that can be revealed immediately", async () => {
    const host = (await call<JoinResult>("POST", "demo", undefined, { name: "Judge" })).data;
    expect(host.room.members).toHaveLength(6);
    const view = (await call<RoomView>("POST", `rooms/${host.room.code}/reveal`, host.token, { confirm: true })).data;
    expect(view.status).toBe("revealed");
    expect(view.awards.length).toBe(5);
    expect(view.missed).toEqual(["Judge"]);
  });
});
