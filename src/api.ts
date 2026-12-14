import type { Answers } from "../shared/questions.ts";
import type { JoinResult, RoomView } from "../shared/types.ts";

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface NeedsConfirm {
  needsConfirm: true;
  missing: number;
  total: number;
}

async function request<T>(method: string, path: string, token?: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "No connection. Check your network and try again");
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok && !(data as { needsConfirm?: boolean }).needsConfirm) {
    throw new ApiError(res.status, data.error ?? "Something went wrong");
  }
  return data;
}

export const api = {
  createRoom: (teamName: string, name: string) => request<JoinResult>("POST", "rooms", undefined, { teamName, name }),
  join: (code: string, name: string) => request<JoinResult>("POST", `rooms/${code}/join`, undefined, { name }),
  peek: (code: string) => request<{ code: string; teamName: string; status: string }>("GET", `rooms/${code}/peek`),
  demo: (name: string) => request<JoinResult>("POST", "demo", undefined, { name }),
  room: (code: string, token: string) => request<RoomView>("GET", `rooms/${code}`, token),
  submit: (code: string, token: string, answers: Answers) => request<RoomView>("POST", `rooms/${code}/answers`, token, { answers }),
  reveal: (code: string, token: string, confirm: boolean) => request<RoomView | NeedsConfirm>("POST", `rooms/${code}/reveal`, token, { confirm }),
  reopen: (code: string, token: string) => request<RoomView>("POST", `rooms/${code}/reopen`, token, {}),
};

export const needsConfirm = (r: RoomView | NeedsConfirm): r is NeedsConfirm => "needsConfirm" in r;
