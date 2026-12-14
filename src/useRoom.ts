import { useCallback, useEffect, useRef, useState } from "react";
import type { RoomView } from "../shared/types.ts";
import { ApiError, api } from "./api.ts";
import type { Session } from "./session.ts";

/** Loads a room and keeps it fresh by polling. Signals when the session is no longer valid. */
export function useRoom(session: Session | null, onInvalid: () => void) {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      const next = await api.room(session.code, session.token);
      if (alive.current) {
        setRoom(next);
        setError(null);
      }
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 404)) onInvalid();
      else if (alive.current) setError(e instanceof Error ? e.message : "Connection problem");
    }
  }, [session, onInvalid]);

  useEffect(() => {
    alive.current = true;
    if (!session) {
      setRoom(null);
      return;
    }
    let timer: number | undefined;
    const tick = async () => {
      await refresh();
      if (!alive.current) return;
      timer = window.setTimeout(tick, document.hidden ? 6000 : 2000);
    };
    void tick();
    return () => {
      alive.current = false;
      window.clearTimeout(timer);
    };
  }, [session, refresh]);

  return { room, setRoom, error, refresh };
}
