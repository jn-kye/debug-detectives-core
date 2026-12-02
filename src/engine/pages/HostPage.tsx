import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HOST_PASSCODE, backend } from "../backend";
import { computeLiveRemainingSeconds, formatCountdown } from "../scoring";
import type { GameSnapshot, TierPackConfig } from "../types";

const HOST_AUTH_KEY = "debug-detectives-host-auth";

interface HostPageProps {
  tier: TierPackConfig;
}

export function HostPage({ tier }: HostPageProps) {
  const [unlocked, setUnlocked] = useState<boolean>(
    () => sessionStorage.getItem(HOST_AUTH_KEY) === "true",
  );
  const [passcodeInput, setPasscodeInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [sessionTitle, setSessionTitle] = useState(`${tier.tierName} Live Workshop`);
  const [durationMins, setDurationMins] = useState(tier.defaultDurationMinutes);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [lookupCode, setLookupCode] = useState("");
  const [projectMode, setProjectMode] = useState(false);
  const [liveRemaining, setLiveRemaining] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!unlocked) return;
    void backend.fetchLatestSession(tier.tierId).then((snap) => {
      if (snap?.session) setSnapshot(snap);
    });
  }, [unlocked, tier.tierId]);

  useEffect(() => {
    if (!snapshot?.session) return;
    setLiveRemaining(computeLiveRemainingSeconds(snapshot.session));
    const unsub = backend.subscribeToSession(snapshot.session.id, (next) => {
      setSnapshot(next);
    });
    return unsub;
  }, [snapshot?.session?.id]);

  useEffect(() => {
    const sess = snapshot?.session;
    if (!sess) return;
    setLiveRemaining(computeLiveRemainingSeconds(sess));
    if (sess.status !== "running") return;
    const id = window.setInterval(() => {
      setLiveRemaining(computeLiveRemainingSeconds(sess));
    }, 1000);
    return () => window.clearInterval(id);
  }, [snapshot?.session]);

  function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (passcodeInput.trim() === HOST_PASSCODE) {
      sessionStorage.setItem(HOST_AUTH_KEY, "true");
      setUnlocked(true);
      setAuthError(null);
    } else {
      setAuthError("Incorrect host passcode.");
    }
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await backend.createSession(tier.tierId, sessionTitle, durationMins);
      const snap = await backend.fetchSessionByCode(created.code);
      if (snap) setSnapshot(snap);
    } finally {
      setBusy(false);
    }
  }

  async function handleLookupSession(e: React.FormEvent) {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    const snap = await backend.fetchSessionByCode(lookupCode);
    if (snap?.session) setSnapshot(snap);
  }

  async function handleTimerAction(nextStatus: "running" | "paused" | "ended") {
    if (!snapshot?.session) return;
    const secs = computeLiveRemainingSeconds(snapshot.session);
    const updated = await backend.updateSessionTimer(snapshot.session.id, nextStatus, secs);
    setSnapshot({ ...snapshot, session: updated });
  }

  if (!unlocked) {
    return (
      <div className="dd-shell dd-center-page">
        <form className="dd-gate-card" onSubmit={handleUnlock}>
          <span className="dd-case-tag">Facilitator Access</span>
          <h1>Host Dashboard</h1>
          <p>Enter your facilitator passcode to create sessions, control the timer, and project the leaderboard.</p>
          <input
            type="password"
            placeholder="Host passcode"
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
          />
          {authError && <div className="dd-alert is-warn">{authError}</div>}
          <button type="submit" className="dd-btn dd-btn-primary dd-btn-full">
            Unlock /host
          </button>
          <Link to="/" className="dd-link-muted">
            ← Back to Student Lobby
          </Link>
        </form>
      </div>
    );
  }

  const rankedTeams = [...(snapshot?.teams ?? [])].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.finished_at && b.finished_at) return a.finished_at.localeCompare(b.finished_at);
    if (a.finished_at) return -1;
    if (b.finished_at) return 1;
    return a.slot_number - b.slot_number;
  });

  if (projectMode && snapshot?.session) {
    return (
      <div className="dd-projector-screen">
        <header className="dd-projector-header">
          <div>
            <span className="dd-case-tag">Live Leaderboard · Code: {snapshot.session.code}</span>
            <h1>{snapshot.session.title}</h1>
          </div>
          <div className="dd-projector-right">
            <div className="dd-projector-timer dd-tabular">{formatCountdown(liveRemaining)}</div>
            <button
              type="button"
              className="dd-btn dd-btn-secondary"
              onClick={() => setProjectMode(false)}
            >
              Exit Projector View
            </button>
          </div>
        </header>

        <ol className="dd-leaderboard-list">
          {rankedTeams.map((team, index) => {
            const members = snapshot.members.filter((m) => m.team_id === team.id);
            return (
              <li key={team.id} className={`dd-lb-row ${index < 3 ? "is-podium" : ""}`}>
                <span className="dd-lb-rank">#{index + 1}</span>
                <div className="dd-lb-team">
                  <strong>{team.name}</strong>
                  <small>
                    {members.length}/5 members · {team.completed_rounds.length}/5 cases · {team.hints_used} hints
                  </small>
                </div>
                <span className="dd-lb-score dd-tabular">{team.score} pts</span>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  return (
    <div className="dd-shell">
      <header className="dd-lobby-header">
        <div className="dd-brand-row">
          <span className="dd-brand-badge">DD</span>
          <div>
            <div className="dd-brand-title">Facilitator Hub (/host)</div>
            <div className="dd-topbar-sub">
              Tier {tier.tierNumber} · {tier.tierName} · {backend.modeLabel}
            </div>
          </div>
        </div>
        <div className="dd-lobby-links">
          {snapshot?.session && (
            <button
              type="button"
              className="dd-btn dd-btn-primary dd-btn-sm"
              onClick={() => setProjectMode(true)}
            >
              Project Leaderboard
            </button>
          )}
          <Link to="/" className="dd-btn dd-btn-ghost dd-btn-sm">
            Open Student Lobby
          </Link>
        </div>
      </header>

      <main className="dd-host-main">
        <section className="dd-host-controls">
          <form className="dd-host-card" onSubmit={handleCreateSession}>
            <h2>Create New Session</h2>
            <div className="dd-field">
              <label htmlFor="hostTitle">Session Title</label>
              <input
                id="hostTitle"
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
              />
            </div>
            <div className="dd-field">
              <label htmlFor="hostDuration">Duration (minutes)</label>
              <input
                id="hostDuration"
                type="number"
                min={5}
                max={120}
                value={durationMins}
                onChange={(e) => setDurationMins(Number(e.target.value))}
              />
            </div>
            <button type="submit" className="dd-btn dd-btn-primary dd-btn-full" disabled={busy}>
              {busy ? "Creating..." : "Create Session & Generate Code"}
            </button>

            <div className="dd-lookup-row">
              <input
                type="text"
                placeholder="Load existing code..."
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
              />
              <button
                type="button"
                className="dd-btn dd-btn-secondary dd-btn-sm"
                onClick={() => void handleLookupSession({ preventDefault: () => {} } as React.FormEvent)}
              >
                Load
              </button>
            </div>
          </form>

          {snapshot?.session && (
            <div className="dd-host-card dd-active-session-card">
              <span className="dd-case-tag">Active Session</span>
              <div className="dd-big-code">{snapshot.session.code}</div>
              <p className="dd-muted-note">Share this code in Zoom chat so teams can claim Slots 1–10.</p>

              <div className="dd-host-timer dd-tabular">{formatCountdown(liveRemaining)}</div>
              <div className="dd-timer-status">Status: {snapshot.session.status.toUpperCase()}</div>

              <div className="dd-timer-buttons">
                {snapshot.session.status !== "running" && snapshot.session.status !== "ended" && (
                  <button
                    type="button"
                    className="dd-btn dd-btn-primary"
                    onClick={() => void handleTimerAction("running")}
                  >
                    {snapshot.session.status === "paused" ? "Resume Timer" : "Start Timer"}
                  </button>
                )}
                {snapshot.session.status === "running" && (
                  <button
                    type="button"
                    className="dd-btn dd-btn-secondary"
                    onClick={() => void handleTimerAction("paused")}
                  >
                    Pause Timer
                  </button>
                )}
                {snapshot.session.status !== "ended" && (
                  <button
                    type="button"
                    className="dd-btn dd-btn-ghost"
                    onClick={() => void handleTimerAction("ended")}
                  >
                    End Session
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {snapshot?.session && (
          <section className="dd-host-grid-card">
            <div className="dd-slots-header">
              <h2>Team Progress Grid</h2>
              <span className="dd-muted-note">Spot stuck breakout rooms at a glance</span>
            </div>
            <div className="dd-host-table-wrap">
              <table className="dd-host-table">
                <thead>
                  <tr>
                    <th>Slot</th>
                    <th>Team Name</th>
                    <th>Members</th>
                    <th>R1</th>
                    <th>R2</th>
                    <th>R3</th>
                    <th>R4</th>
                    <th>R5</th>
                    <th>Hints</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.teams.map((team) => {
                    const members = snapshot.members.filter((m) => m.team_id === team.id);
                    return (
                      <tr key={team.id}>
                        <td className="dd-tabular">#{team.slot_number}</td>
                        <td><strong>{team.name}</strong></td>
                        <td className="dd-tabular">{members.length}/5</td>
                        {[1, 2, 3, 4, 5].map((r) => {
                          const done = team.completed_rounds.includes(r);
                          const cur = team.current_round === r && !done;
                          return (
                            <td key={r}>
                              <span className={`dd-cell-dot ${done ? "is-done" : cur ? "is-cur" : ""}`}>
                                {done ? "✓" : cur ? "•" : "—"}
                              </span>
                            </td>
                          );
                        })}
                        <td className="dd-tabular">{team.hints_used}</td>
                        <td className="dd-tabular"><strong>{team.score}</strong></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
