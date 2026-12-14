import { useState } from "react";
import { MAX_REVEALS, MIN_MEMBERS_TO_REVEAL } from "../../shared/questions.ts";
import type { RoomView } from "../../shared/types.ts";
import { api, needsConfirm } from "../api.ts";
import { TROPHY } from "../art.ts";

interface Props {
  room: RoomView;
  meId: string;
  token: string;
  onRoom: (room: RoomView) => void;
  onAnswer: () => void;
  onLeave: () => void;
}

export function Lobby({ room, meId, token, onRoom, onAnswer, onLeave }: Props) {
  const [copied, setCopied] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ missing: number; total: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isHost = room.hostId === meId;
  const me = room.members.find((m) => m.id === meId);
  const submitted = room.members.filter((m) => m.submitted).length;
  const canReveal = submitted >= MIN_MEMBERS_TO_REVEAL && room.revealCount < MAX_REVEALS;
  const generating = room.status === "generating";

  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setError("Copy is blocked in this browser. Select the code by hand.");
    }
  }

  async function reveal(force: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.reveal(room.code, token, force);
      if (needsConfirm(res)) setConfirm({ missing: res.missing, total: res.total });
      else {
        setConfirm(null);
        onRoom(res);
      }
    } catch (e) {
      setConfirm(null);
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  if (generating) {
    return (
      <main className="col">
        <div className="writing">
          <div className="trophy">
            <img src={TROPHY} alt="" />
          </div>
          <h2 className="display">Writing the awards</h2>
          <p className="muted" style={{ marginTop: 10 }}>This takes a few seconds.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="col wide">
      <div className="topbar">
        <span className="muted">Room</span>
        <button className="linkbtn" onClick={onLeave}>
          Leave
        </button>
      </div>
      <div className="glass card">
        <h2 className="display">{room.teamName}</h2>
        <div className="room-code">
          <span className="code-pill" aria-label={`Room code ${room.code.split("").join(" ")}`}>{room.code}</span>
          <button className="btn ghost small" onClick={() => void copy("code", room.code)}>
            {copied === "code" ? "Copied" : "Copy code"}
          </button>
          <button className="btn ghost small" onClick={() => void copy("link", `${location.origin}/?room=${room.code}`)}>
            {copied === "link" ? "Copied" : "Copy invite link"}
          </button>
        </div>

        <div className="lobby-grid">
          <div>
        <div className="muted">
          {submitted} of {room.members.length} answered
        </div>
        <ul className="members">
          {room.members.map((m) => (
            <li key={m.id}>
              <span>
                {m.name}
                {m.id === room.hostId ? " (host)" : ""}
                {m.id === meId ? " (you)" : ""}
              </span>
              <span className={`badge${m.submitted ? " done" : ""}`}>{m.submitted ? "Answered" : "Not yet"}</span>
            </li>
          ))}
        </ul>

          </div>
          <div>
        <div className="stack">
          <button className={`btn${me?.submitted ? " ghost" : ""}`} onClick={onAnswer}>
            {me?.submitted ? "Edit my answers" : "Answer the questions"}
          </button>
          {isHost ? (
            <>
              <button className="btn" disabled={!canReveal || busy} onClick={() => void reveal(false)}>
                {busy ? "One moment" : "Reveal the awards"}
              </button>
              {submitted < MIN_MEMBERS_TO_REVEAL && <p className="muted">Reveal opens when {MIN_MEMBERS_TO_REVEAL} people have answered.</p>}
              {room.revealCount >= MAX_REVEALS && <p className="muted">This room used all {MAX_REVEALS} reveals.</p>}
            </>
          ) : (
            <p className="notice">The host reveals the awards when everyone is ready. This page updates by itself.</p>
          )}
        </div>
          </div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </div>

      {confirm && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="glass dialog">
            <h3 id="confirm-title">Reveal now?</h3>
            <p className="muted">
              {confirm.missing} of {confirm.total} haven't answered yet. They will be left out of the ceremony.
            </p>
            <div className="row">
              <button className="btn ghost" onClick={() => setConfirm(null)}>
                Wait
              </button>
              <button className="btn" disabled={busy} onClick={() => void reveal(true)}>
                Reveal anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
