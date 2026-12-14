// Local test harness: Postgres via @netlify/database-dev, a fake Anthropic endpoint, and the real API function on :8788.
import http from "node:http";
import { NetlifyDB } from "@netlify/database-dev";

const db = new NetlifyDB({ logger: () => {} });
process.env.NETLIFY_DB_URL = await db.start();
await db.applyMigrations(new URL("../netlify/database/migrations", import.meta.url).pathname);

const fake = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const payload = JSON.parse(JSON.parse(body).messages[0].content.split("\n\n")[0]);
    const titles = ["Chief Millisecond Hunter", "Keeper of the Green Build", "Lord of the Long Meeting", "Patron Saint of Small Fixes", "Archivist of Hard Lessons", "Grand Wizard of Staging", "Minister of Quiet Wins", "Duchess of Documentation"];
    const awards = payload.members.map((m, i) => ({
      id: m.id,
      title: titles[i % titles.length],
      citation: m.answered ? `${m.name} shipped "${String(m.answers.proud).slice(0, 60)}" and the team noticed.` : `${m.name} was named by teammates this year.`,
    }));
    const text = JSON.stringify({ recap: `${payload.team} had a year of faster pages, calmer releases and one very long retro.`, awards });
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
  });
}).listen(8799);

process.env.ANTHROPIC_BASE_URL = "http://localhost:8799";
process.env.ANTHROPIC_API_KEY = "test";
const handler = (await import("../netlify/functions/api.ts")).default;

http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const r = await handler(new Request(`http://localhost:8788${req.url}`, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : body }), {});
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(8788, () => console.log("harness ready"));
process.on("SIGTERM", async () => { fake.close(); await db.stop(); process.exit(0); });
