export interface Session {
  code: string;
  token: string;
  memberId: string;
}

const KEY = "awards.session";

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Session>;
    return v.code && v.token && v.memberId ? { code: v.code, token: v.token, memberId: v.memberId } : null;
  } catch {
    return null;
  }
}

export function saveSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable, session lives in memory only */
  }
}
