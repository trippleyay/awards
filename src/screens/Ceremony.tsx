import { useMemo, useState } from "react";
import type { AwardView, RoomView } from "../../shared/types.ts";
import { api } from "../api.ts";
import { TROPHY } from "../art.ts";
import { downloadAwardCard } from "../card.ts";

interface Props {
  room: RoomView;
  meId: string;
  token: string;
  onRoom: (room: RoomView) => void;
  onLeave: () => void;
}

export function Ceremony({ room, meId, token, onRoom, onLeave }: Props) {
  const awards = useMemo(() => {
    const order = new Map(room.members.map((m, i) => [m.id, i]));
    return [...room.awards].sort((a, b) => (order.get(a.memberId) ?? 0) - (order.get(b.memberId) ?? 0));
  }, [room.awards, room.members]);

  const [step, setStep] = useState(-1);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isHost = room.hostId === meId;
  const total = awards.length;

  async function save(a: AwardView) {
    setBusy(a.memberId);
    setError(null);
    try {
      await downloadAwardCard(a, room.teamName, TROPHY);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the card");
    } finally {
      setBusy(null);
    }
  }

  async function reopen() {
    setBusy("reopen");
    setError(null);
    try {
      onRoom(await api.reopen(room.code, token));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  }

  if (step === -1) {
    return (
      <main className="col stage">
        <div className="trophy">
          <img src={TROPHY} alt="" />
        </div>
        <h1 className="display" style={{ marginTop: 8 }}>The awards are in</h1>
        <p className="lead" style={{ margin: "14px auto 24px" }}>
          {room.teamName} has {total} {total === 1 ? "award" : "awards"} to hand out.
        </p>
        <button className="btn" onClick={() => setStep(0)}>
          Start the ceremony
        </button>
        <p style={{ marginTop: 14 }}>
          <button className="linkbtn" onClick={onLeave}>
            Leave room
          </button>
        </p>
      </main>
    );
  }

  const award = awards[step];
  if (award) {
    return (
      <main className="col stage wide" key={award.memberId}>
        <div className="progress" aria-label={`Award ${step + 1} of ${total}`}>
          {awards.map((a, i) => (
            <i key={a.memberId} className={i <= step ? "on" : ""} />
          ))}
        </div>
        <div className="award-layout">
          <div className="trophy">
            <img src={TROPHY} alt="" />
          </div>
          <div className="award-side">
            <div className="glass award">
              <div className="award-body">
                {award.memberId === meId && <div className="you">That is you</div>}
                <div className="for">The award goes to</div>
                <div className="who">{award.name}</div>
                <div className="title gold-text">{award.title}</div>
                <hr />
                <p className="citation">{award.citation}</p>
              </div>
            </div>
            <div className="row">
              <button className="btn ghost small" onClick={() => void save(award)} disabled={busy !== null}>
                {busy === award.memberId ? "Creating" : "Save card"}
              </button>
              <button className="btn" onClick={() => setStep(step + 1)}>
                {step === total - 1 ? "See the recap" : "Next award"}
              </button>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="col recap-page">
      <div className="recap-layout">
        <div className="glass card recap-card">
          <h2 className="display">{room.teamName}</h2>
          {room.recap && <p className="lead">{room.recap}</p>}
        </div>
        <div className="recap-side">
          <div className="recap-list">
            {awards.map((a) => (
              <div className="recap-item glass" key={a.memberId}>
                <div>
                  <b>{a.name}</b>
                  <span>{a.title}</span>
                </div>
                <button className="btn ghost small" onClick={() => void save(a)} disabled={busy !== null}>
                  {busy === a.memberId ? "Creating" : "Save card"}
                </button>
              </div>
            ))}
            {room.missed.length > 0 && (
              <div className="notice">Missed the ceremony: {room.missed.join(", ")}</div>
            )}
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            <button className="btn ghost" onClick={() => setStep(0)}>
              Watch again
            </button>
            {isHost && (
              <button className="btn ghost" onClick={() => void reopen()} disabled={busy !== null}>
                {busy === "reopen" ? "Reopening" : "Reopen the room"}
              </button>
            )}
          </div>
          <p style={{ textAlign: "center", marginTop: 16 }}>
            <button className="linkbtn" onClick={onLeave}>
              Leave room
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
