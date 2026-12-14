import { useState, type FormEvent } from "react";
import { NAME_MAX, TEAM_MAX } from "../../shared/questions.ts";
import type { JoinResult } from "../../shared/types.ts";
import { api } from "../api.ts";

interface Props {
  initialCode: string;
  onEnter: (result: JoinResult) => void;
}

export function Home({ initialCode, onEnter }: Props) {
  const [tab, setTab] = useState<"host" | "join">(initialCode ? "join" : "host");
  const [team, setTeam] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<JoinResult>) {
    setBusy(true);
    setError(null);
    try {
      onEnter(await action());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (tab === "host") void run(() => api.createRoom(team.trim(), name.trim()));
    else void run(() => api.join(code.trim().toUpperCase(), name.trim()));
  }

  const ready = name.trim().length > 0 && (tab === "host" ? team.trim().length > 0 : code.trim().length >= 4);

  return (
    <main className="home">
      <div className="trophies" aria-hidden="true">
        <img className="t-slab" src="/art/slab.png" alt="" />
        <img className="t-gem" src="/art/gem.png" alt="" />
        <img className="t-star" src="/art/star.png" alt="" />
      </div>
      <div className="panel">
      <div className="intro">
        <h1 className="display">
          2026
          <br />
          Awards
        </h1>
        <p className="lead">Everyone on your team answers nine quick questions. An AI hands each person an award that fits.</p>
      </div>
      <form className="glass card form" onSubmit={submit}>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "host"} onClick={() => setTab("host")}>
            Start a room
          </button>
          <button type="button" role="tab" aria-selected={tab === "join"} onClick={() => setTab("join")}>
            Join a room
          </button>
        </div>
        {tab === "host" ? (
          <label className="field">
            <span>Team name</span>
            <input className="input" value={team} maxLength={TEAM_MAX} onChange={(e) => setTeam(e.target.value)} placeholder="The Night Shift" autoComplete="off" />
          </label>
        ) : (
          <label className="field">
            <span>Room code</span>
            <input className="input code" value={code} maxLength={5} onChange={(e) => setCode(e.target.value)} placeholder="K7M2Q" autoComplete="off" />
          </label>
        )}
        <label className="field">
          <span>Your name</span>
          <input className="input" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} placeholder="Emily" autoComplete="given-name" />
        </label>
        <button className="btn" type="submit" disabled={!ready || busy}>
          {busy ? "One moment" : tab === "host" ? "Start the ceremony" : "Join the room"}
        </button>
        {error && <p className="error" role="alert">{error}</p>}
        <p style={{ textAlign: "center", marginTop: 16 }}>
          <button
            type="button"
            className="linkbtn"
            disabled={busy}
            onClick={() => void run(() => api.demo(name.trim() || "Guest"))}
          >
            Try it with a sample team
          </button>
        </p>
      </form>
      </div>
    </main>
  );
}
