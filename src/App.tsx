import { useCallback, useEffect, useState } from "react";
import type { JoinResult } from "../shared/types.ts";
import { api } from "./api.ts";
import { Aurora } from "./ui/Aurora.tsx";
import { Ceremony } from "./screens/Ceremony.tsx";
import { Home } from "./screens/Home.tsx";
import { Lobby } from "./screens/Lobby.tsx";
import { Questions } from "./screens/Questions.tsx";
import { loadSession, saveSession, type Session } from "./session.ts";
import { useRoom } from "./useRoom.ts";

const initialCode = (new URLSearchParams(location.search).get("room") ?? "").toUpperCase().slice(0, 5);

export function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [answering, setAnswering] = useState<boolean | null>(null);

  const leave = useCallback(() => {
    saveSession(null);
    setSession(null);
    setAnswering(null);
    history.replaceState(null, "", "/");
  }, []);

  const { room, setRoom, error } = useRoom(session, leave);

  const enter = (r: JoinResult) => {
    const s = { code: r.room.code, token: r.token, memberId: r.memberId };
    saveSession(s);
    setRoom(r.room);
    setSession(s);
    setAnswering(null);
    history.replaceState(null, "", "/");
  };

  const me = room?.members.find((m) => m.id === session?.memberId);

  useEffect(() => {
    if (room && me && answering === null) setAnswering(!me.submitted && room.status === "open");
  }, [room, me, answering]);

  let view;
  if (!session) {
    view = <Home initialCode={initialCode} onEnter={enter} />;
  } else if (!room || !me || answering === null) {
    view = (
      <main className="col">
        <p className="muted" style={{ textAlign: "center", padding: "60px 0" }}>{error ?? "Loading the room"}</p>
      </main>
    );
  } else if (room.status === "revealed") {
    view = <Ceremony room={room} meId={me.id} token={session.token} onRoom={setRoom} onLeave={leave} />;
  } else if (answering && room.status === "open") {
    view = (
      <Questions
        room={room}
        meId={me.id}
        initial={{}}
        onCancel={me.submitted ? () => setAnswering(false) : null}
        onSubmit={async (answers) => {
          setRoom(await api.submit(session.code, session.token, answers));
          setAnswering(false);
        }}
      />
    );
  } else {
    view = (
      <Lobby room={room} meId={me.id} token={session.token} onRoom={setRoom} onAnswer={() => setAnswering(true)} onLeave={leave} />
    );
  }

  return (
    <>
      <Aurora />
      <div className={session ? "app" : "app app-home"}>{view}</div>
    </>
  );
}
