import { useEffect, useState } from "react";
import { computeLiveRemainingSeconds, formatCountdown } from "../scoring";
import type { Session, Team, TierPackConfig } from "../types";

interface TopBarProps {
  tier: TierPackConfig;
  session: Session;
  team: Team;
  activeRound: number;
  onSelectRound: (roundNumber: number) => void;
  onLeaveTeam: () => void;
}

export function TopBar({
  tier,
  session,
  team,
  activeRound,
  onSelectRound,
  onLeaveTeam,
}: TopBarProps) {
  const [remaining, setRemaining] = useState(() => computeLiveRemainingSeconds(session));

  useEffect(() => {
    setRemaining(computeLiveRemainingSeconds(session));
    if (session.status !== "running") return;
    const id = window.setInterval(() => {
      setRemaining(computeLiveRemainingSeconds(session));
    }, 1000);
    return () => window.clearInterval(id);
  }, [session]);

  return (
    <header className="dd-topbar">
      <div className="dd-topbar-left">
        <span className="dd-brand-badge">DD</span>
        <div>
          <div className="dd-brand-title">
            Debug Detectives <span className="dd-tier-pill">Tier {tier.tierNumber} · {tier.tierName}</span>
          </div>
          <div className="dd-topbar-sub">
            {team.name} (Slot {team.slot_number}) · Session {session.code}
          </div>
        </div>
      </div>

      <nav className="dd-round-pills" aria-label="Cases">
        {tier.rounds.map((r) => {
          const isDone = team.completed_rounds.includes(r.roundNumber);
          const isActive = activeRound === r.roundNumber;
          return (
            <button
              key={r.roundNumber}
              type="button"
              className={`dd-round-pill ${isActive ? "is-active" : ""} ${isDone ? "is-done" : ""}`}
              onClick={() => onSelectRound(r.roundNumber)}
              title={`Case #0${r.roundNumber}: ${r.title}`}
            >
              <span>#{r.roundNumber}</span>
              {isDone && <span aria-hidden="true">✓</span>}
            </button>
          );
        })}
      </nav>

      <div className="dd-topbar-right">
        <div className={`dd-stat-chip ${session.status === "running" ? "is-live" : ""}`}>
          <span className="dd-stat-label">{session.status === "waiting" ? "Waiting" : "Time"}</span>
          <strong className="dd-tabular">{formatCountdown(remaining)}</strong>
        </div>
        <div className="dd-stat-chip">
          <span className="dd-stat-label">Score</span>
          <strong className="dd-tabular">{team.score}</strong>
        </div>
        <button type="button" className="dd-btn dd-btn-ghost dd-btn-sm" onClick={onLeaveTeam}>
          Switch team
        </button>
      </div>
    </header>
  );
}
