import Anthropic from "@anthropic-ai/sdk";
import {
  InvalidCeremonyError,
  SYSTEM_PROMPT,
  awardedIds,
  buildUserPayload,
  parseCeremony,
  type GeneratedCeremony,
  type PromptMember,
} from "./awards.ts";

export const MODEL = "claude-haiku-5-5";

export type TextModel = (system: string, user: string) => Promise<string>;

/** Calls the model through Netlify AI Gateway. The SDK reads the injected gateway env vars. */
export const gatewayModel: TextModel = async (system, user) => {
  const client = new Anthropic();
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system,
    messages: [{ role: "user", content: user }],
  });
  return res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
};

/** Generates a validated ceremony, retrying once when the output breaks the rules. */
export async function generateCeremony(
  teamName: string,
  members: PromptMember[],
  model: TextModel = gatewayModel,
): Promise<GeneratedCeremony> {
  const expected = awardedIds(members);
  const payload = buildUserPayload(teamName, members);
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const hint = attempt === 0 ? "" : `\n\nYour previous reply was rejected: ${(lastError as Error).message}. Fix it.`;
    const text = await model(SYSTEM_PROMPT, payload + hint);
    try {
      return parseCeremony(text, expected);
    } catch (e) {
      if (!(e instanceof InvalidCeremonyError)) throw e;
      lastError = e;
    }
  }
  throw lastError;
}
