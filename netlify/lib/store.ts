import { randomBytes, randomUUID } from "node:crypto";
import { getDatabase, type DatabaseConnection } from "@netlify/database";
import { MAX_MEMBERS, MAX_REVEALS, type Answers } from "../../shared/questions.ts";
import type { AwardView, RoomView } from "../../shared/types.ts";
import { countVotes, type GeneratedCeremony, type PromptMember } from "./awards.ts";

let connection: DatabaseConnection | undefined;
const db = () => (connection ??= getDatabase());

/** Closes the shared pool. Used by tests before the database stops. */
export async function closeDb() {
  const c = connection;
  connection = undefined;
  await c?.pool.end();
}

interface RoomRow {
  code: string;
  team_name: string;
  status: "open" | "generating" | "revealed";
  host_member_id: string | null;
  recap: string | null;
  reveal_count: number;
}
interface MemberRow {
  id: string;
  name: string;
  answers: Answers | null;
  submitted_at: Date | null;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from(randomBytes(5), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
const newToken = () => randomBytes(24).toString("base64url");

export class StoreError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function createRoom(teamName: string, hostName: string) {
  const { sql } = db();
  const memberId = randomUUID();
  const token = newToken();
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const inserted = await sql<{ code: string }>`
      INSERT INTO rooms (code, team_name) VALUES (${code}, ${teamName})
      ON CONFLICT (code) DO NOTHING RETURNING code`.execute();
    if (inserted.length === 0) continue;
    await sql`INSERT INTO members (id, room_code, name, token) VALUES (${memberId}, ${code}, ${hostName}, ${token})`.execute();
    await sql`UPDATE rooms SET host_member_id = ${memberId} WHERE code = ${code}`.execute();
    return { code, memberId, token };
  }
  throw new StoreError(500, "Could not allocate a room code");
}

export async function getRoomRow(code: string): Promise<RoomRow> {
  const rows = await db().sql<RoomRow>`SELECT code, team_name, status, host_member_id, recap, reveal_count FROM rooms WHERE code = ${code}`.execute();
  const row = rows[0];
  if (!row) throw new StoreError(404, "Room not found");
  return row;
}

export async function getMembers(code: string): Promise<MemberRow[]> {
  return db().sql<MemberRow>`SELECT id, name, answers, submitted_at FROM members WHERE room_code = ${code} ORDER BY created_at, id`.execute();
}

export async function authenticate(code: string, token: string | null): Promise<{ id: string; name: string }> {
  if (!token) throw new StoreError(401, "Missing token");
  const rows = await db().sql<{ id: string; name: string }>`SELECT id, name FROM members WHERE room_code = ${code} AND token = ${token}`.execute();
  const row = rows[0];
  if (!row) throw new StoreError(401, "Invalid token");
  return row;
}

export async function addMember(code: string, name: string) {
  const room = await getRoomRow(code);
  if (room.status !== "open") throw new StoreError(409, "The awards were already revealed");
  const memberId = randomUUID();
  const token = newToken();
  // The count check and insert run in one statement so concurrent joins cannot exceed the cap.
  const rows = await db().sql<{ id: string }>`
    INSERT INTO members (id, room_code, name, token)
    SELECT ${memberId}, ${code}, ${name}, ${token}
    WHERE (SELECT COUNT(*) FROM members WHERE room_code = ${code}) < ${MAX_MEMBERS}
    ON CONFLICT DO NOTHING
    RETURNING id`.execute();
  if (rows.length === 0) {
    const members = await getMembers(code);
    if (members.length >= MAX_MEMBERS) throw new StoreError(409, "This room is full");
    throw new StoreError(409, "That name is already taken in this room");
  }
  return { memberId, token };
}

export async function saveAnswers(code: string, memberId: string, answers: Answers) {
  const rows = await db().sql<{ id: string }>`
    UPDATE members SET answers = ${JSON.stringify(answers)}::jsonb, submitted_at = NOW()
    WHERE id = ${memberId} AND room_code = ${code}
      AND (SELECT status FROM rooms WHERE code = ${code}) = 'open'
    RETURNING id`.execute();
  if (rows.length === 0) throw new StoreError(409, "The awards were already revealed");
}

/** Atomically moves open to generating. Returns false when the room is not open or hit the reveal cap. */
export async function claimReveal(code: string): Promise<boolean> {
  const rows = await db().sql<{ code: string }>`
    UPDATE rooms SET status = 'generating', reveal_count = reveal_count + 1
    WHERE code = ${code} AND status = 'open' AND reveal_count < ${MAX_REVEALS}
    RETURNING code`.execute();
  return rows.length === 1;
}

export async function releaseReveal(code: string) {
  await db().sql`UPDATE rooms SET status = 'open', reveal_count = GREATEST(reveal_count - 1, 0) WHERE code = ${code} AND status = 'generating'`.execute();
}

export async function saveCeremony(code: string, ceremony: GeneratedCeremony) {
  const client = await db().pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM awards WHERE room_code = $1", [code]);
    for (const a of ceremony.awards) {
      await client.query("INSERT INTO awards (member_id, room_code, title, citation) VALUES ($1, $2, $3, $4)", [a.id, code, a.title, a.citation]);
    }
    await client.query("UPDATE rooms SET status = 'revealed', recap = $2 WHERE code = $1", [code, ceremony.recap]);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function reopenRoom(code: string) {
  const client = await db().pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM awards WHERE room_code = $1", [code]);
    await client.query("UPDATE rooms SET status = 'open', recap = NULL WHERE code = $1 AND status = 'revealed'", [code]);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function promptMembers(code: string): Promise<PromptMember[]> {
  const members = await getMembers(code);
  const tally = countVotes(members);
  return members.map((m) => ({ id: m.id, name: m.name, answers: m.answers, votesReceived: tally.get(m.id)! }));
}

export async function roomView(code: string): Promise<RoomView> {
  const [room, members, awardRows] = await Promise.all([
    getRoomRow(code),
    getMembers(code),
    db().sql<{ member_id: string; title: string; citation: string }>`SELECT member_id, title, citation FROM awards WHERE room_code = ${code}`.execute(),
  ]);
  const names = new Map(members.map((m) => [m.id, m.name]));
  const awards: AwardView[] = awardRows.map((a) => ({ memberId: a.member_id, name: names.get(a.member_id) ?? "", title: a.title, citation: a.citation }));
  const awarded = new Set(awards.map((a) => a.memberId));
  return {
    code: room.code,
    teamName: room.team_name,
    status: room.status,
    hostId: room.host_member_id ?? "",
    revealCount: room.reveal_count,
    members: members.map((m) => ({ id: m.id, name: m.name, submitted: m.submitted_at !== null })),
    recap: room.recap,
    awards,
    missed: room.status === "revealed" ? members.filter((m) => !awarded.has(m.id)).map((m) => m.name) : [],
  };
}

export async function insertDemoMember(code: string, name: string, answers: Answers | null) {
  const id = randomUUID();
  await db().sql`
    INSERT INTO members (id, room_code, name, token, answers, submitted_at)
    VALUES (${id}, ${code}, ${name}, ${newToken()}, ${answers ? JSON.stringify(answers) : null}::jsonb, ${answers ? new Date() : null})`.execute();
}
