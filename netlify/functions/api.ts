import type { Config, Context } from "@netlify/functions";
import { MAX_REVEALS, MIN_MEMBERS_TO_REVEAL } from "../../shared/questions.ts";
import type { JoinResult } from "../../shared/types.ts";
import { generateCeremony } from "../lib/ai.ts";
import { DEMO_MEMBERS, DEMO_TEAM, DEMO_VOTES } from "../lib/demo.ts";
import {
  StoreError,
  addMember,
  authenticate,
  claimReveal,
  createRoom,
  getMembers,
  getRoomRow,
  insertDemoMember,
  promptMembers,
  releaseReveal,
  reopenRoom,
  roomView,
  saveAnswers,
  saveCeremony,
} from "../lib/store.ts";
import { cleanAnswers, cleanName, cleanTeam } from "../lib/validate.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const fail = (status: number, error: string) => json({ error }, status);

async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const v = await req.json();
    return typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const bearer = (req: Request) => req.headers.get("authorization")?.replace(/^Bearer /, "") ?? null;
const normalizeCode = (c: string | undefined) => (c ?? "").toUpperCase();

async function joinResult(code: string, memberId: string, token: string): Promise<JoinResult> {
  return { token, memberId, room: await roomView(code) };
}

async function requireHost(code: string, req: Request) {
  const me = await authenticate(code, bearer(req));
  const room = await getRoomRow(code);
  if (room.host_member_id !== me.id) throw new StoreError(403, "Only the host can do that");
  return room;
}

async function reveal(code: string, req: Request) {
  const room = await requireHost(code, req);
  const input = await body(req);
  const members = await getMembers(code);
  const submitted = members.filter((m) => m.submitted_at !== null).length;
  if (submitted < MIN_MEMBERS_TO_REVEAL) {
    return fail(400, `At least ${MIN_MEMBERS_TO_REVEAL} teammates need to answer first`);
  }
  const missing = members.length - submitted;
  if (missing > 0 && input.confirm !== true) {
    return json({ needsConfirm: true, missing, total: members.length }, 409);
  }
  if (room.reveal_count >= MAX_REVEALS) return fail(429, "This room reached its reveal limit");
  if (!(await claimReveal(code))) return fail(409, "The awards are already being revealed");
  try {
    const people = await promptMembers(code);
    const ceremony = await generateCeremony(room.team_name, people);
    await saveCeremony(code, ceremony);
  } catch (e) {
    await releaseReveal(code);
    console.error("reveal failed", e);
    return fail(502, "The awards could not be written. Try again in a moment");
  }
  return json(await roomView(code));
}

async function createDemo(req: Request) {
  const input = await body(req);
  const hostName = cleanName(input.name) ?? "You";
  const { code, memberId, token } = await createRoom(DEMO_TEAM, hostName);
  for (const m of DEMO_MEMBERS) {
    const votes = DEMO_VOTES[m.name];
    if (!votes) throw new Error(`Missing demo votes for ${m.name}`);
    await insertDemoMember(code, m.name, m.answers(votes));
  }
  return json(await joinResult(code, memberId, token), 201);
}

async function route(req: Request, context: Context): Promise<Response> {
  const parts = new URL(req.url).pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
  const [root, rawCode, action] = parts;
  void context;

  if (root === "demo" && req.method === "POST") return createDemo(req);

  if (root !== "rooms") return fail(404, "Not found");

  if (!rawCode && req.method === "POST") {
    const input = await body(req);
    const team = cleanTeam(input.teamName);
    const name = cleanName(input.name);
    if (!team || !name) return fail(400, "Enter a team name and your name");
    const { code, memberId, token } = await createRoom(team, name);
    return json(await joinResult(code, memberId, token), 201);
  }

  const code = normalizeCode(rawCode);
  if (!code) return fail(404, "Not found");

  if (!action && req.method === "GET") {
    await authenticate(code, bearer(req));
    return json(await roomView(code));
  }

  if (action === "peek" && req.method === "GET") {
    const room = await getRoomRow(code);
    return json({ code: room.code, teamName: room.team_name, status: room.status });
  }

  if (action === "join" && req.method === "POST") {
    const name = cleanName((await body(req)).name);
    if (!name) return fail(400, "Enter your name");
    const { memberId, token } = await addMember(code, name);
    return json(await joinResult(code, memberId, token), 201);
  }

  if (action === "answers" && req.method === "POST") {
    const me = await authenticate(code, bearer(req));
    const members = await getMembers(code);
    const answers = cleanAnswers((await body(req)).answers, me.name, members.map((m) => m.name));
    if (!answers) return fail(400, "Some answers are missing or too long");
    await saveAnswers(code, me.id, answers);
    return json(await roomView(code));
  }

  if (action === "reveal" && req.method === "POST") return reveal(code, req);

  if (action === "reopen" && req.method === "POST") {
    await requireHost(code, req);
    await reopenRoom(code);
    return json(await roomView(code));
  }

  return fail(404, "Not found");
}

export default async (req: Request, context: Context): Promise<Response> => {
  try {
    return await route(req, context);
  } catch (e) {
    if (e instanceof StoreError) return fail(e.status, e.message);
    console.error("api error", e);
    return fail(500, "Something went wrong");
  }
};

export const config: Config = { path: "/api/*" };
