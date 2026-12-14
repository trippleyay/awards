import { NAME_MAX, QUESTIONS, TEAM_MAX, type Answers } from "../../shared/questions.ts";

const collapse = (s: string) => s.replace(/\s+/g, " ").trim();

export function cleanName(v: unknown, max = NAME_MAX): string | null {
  if (typeof v !== "string") return null;
  const s = collapse(v);
  return s.length >= 1 && s.length <= max ? s : null;
}

export const cleanTeam = (v: unknown) => cleanName(v, TEAM_MAX);

/**
 * Validates a submission. Text answers are required and length capped; member picks must be
 * names from the room other than the author.
 */
export function cleanAnswers(v: unknown, authorName: string, roomNames: string[]): Answers | null {
  if (typeof v !== "object" || v === null) return null;
  const input = v as Record<string, unknown>;
  const out: Answers = {};
  const names = new Map(roomNames.map((n) => [n.toLowerCase(), n]));
  for (const q of QUESTIONS) {
    const raw = input[q.id];
    if (typeof raw !== "string") return null;
    const s = collapse(raw);
    if (!s) return null;
    if (q.kind === "member") {
      const match = names.get(s.toLowerCase());
      if (!match || match.toLowerCase() === authorName.toLowerCase()) return null;
      out[q.id] = match;
    } else {
      if (s.length > q.max) return null;
      out[q.id] = s;
    }
  }
  return out;
}
