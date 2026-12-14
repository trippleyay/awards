import { useState } from "react";
import { QUESTIONS, type Answers } from "../../shared/questions.ts";
import type { RoomView } from "../../shared/types.ts";

interface Props {
  room: RoomView;
  meId: string;
  initial: Answers;
  onSubmit: (answers: Answers) => Promise<void>;
  onCancel: (() => void) | null;
}

export function Questions({ room, meId, initial, onSubmit, onCancel }: Props) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = QUESTIONS[step];
  if (!q) return null;
  const value = answers[q.id] ?? "";
  const last = step === QUESTIONS.length - 1;
  const others = room.members.filter((m) => m.id !== meId);
  const set = (v: string) => setAnswers((a) => ({ ...a, [q.id]: v }));
  const filled = value.trim().length > 0;

  async function next() {
    if (!last) return setStep(step + 1);
    setBusy(true);
    setError(null);
    try {
      await onSubmit(Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, v.trim()])));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="col">
      <div className="topbar">
        <span className="muted">{room.teamName}</span>
        {onCancel && (
          <button className="linkbtn" onClick={onCancel}>
            Back to room
          </button>
        )}
      </div>
      <div className="progress" aria-label={`Question ${step + 1} of ${QUESTIONS.length}`}>
        {QUESTIONS.map((x, i) => (
          <i key={x.id} className={i <= step ? "on" : ""} />
        ))}
      </div>
      <div className="glass card" key={q.id}>
        <div className="q-section">{q.section}</div>
        <h2 className="q-prompt">{q.prompt}</h2>
        {q.kind === "text" && (
          <>
            <textarea className="input" value={value} maxLength={q.max} placeholder={q.placeholder} onChange={(e) => set(e.target.value)} autoFocus />
            <div className="counter">{value.length} / {q.max}</div>
          </>
        )}
        {q.kind === "word" && <input className="input" value={value} maxLength={q.max} onChange={(e) => set(e.target.value)} autoFocus />}
        {q.kind === "member" &&
          (others.length === 0 ? (
            <p className="notice">Nobody else has joined yet. Share the room code first.</p>
          ) : (
            <div className="chips" role="group" aria-label="Pick a teammate">
              {others.map((m) => (
                <button key={m.id} type="button" className="chip" aria-pressed={value === m.name} onClick={() => set(m.name)}>
                  {m.name}
                </button>
              ))}
            </div>
          ))}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          {step > 0 && (
            <button className="btn ghost small" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          <button className="btn" onClick={() => void next()} disabled={!filled || busy}>
            {last ? (busy ? "Saving" : "Submit my answers") : "Next"}
          </button>
        </div>
      </div>
    </main>
  );
}
