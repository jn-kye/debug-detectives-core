import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { backend } from "../backend";
import { DebugWorkspace } from "../components/DebugWorkspace";
import { SpotWorkspace } from "../components/SpotWorkspace";
import { TopBar } from "../components/TopBar";
import type { GameSnapshot, TierPackConfig } from "../types";
import { ACTIVE_JOIN_KEY, type SavedJoin } from "./LobbyPage";

interface PlayPageProps {
  tier: TierPackConfig;
}

export function PlayPage({ tier }: PlayPageProps) {
  const navigate = useNavigate();
  const [savedJoin, setSavedJoin] = useState<SavedJoin | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [activeRound, setActiveRound] = useState<number>(1);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem(ACTIVE_JOIN_KEY);
    if (!raw) {
      navigate("/");
      return;
    }
    try {
      const parsed = JSON.parse(raw) as SavedJoin;
      setSavedJoin(parsed);
      void backend.fetchSessionByCode(parsed.sessionCode).then((snap) => {
        if (!snap?.session) {
          localStorage.removeItem(ACTIVE_JOIN_KEY);
          navigate("/");
          return;
        }
        setSnapshot(snap);
        const myTeam = snap.teams.find((t) => t.id === parsed.teamId);
        if (myTeam) setActiveRound(myTeam.current_round);
      });
    } catch {
      navigate("/");
    }
  }, [navigate]);

  useEffect(() => {
    if (!snapshot?.session) return;
    return backend.subscribeToSession(snapshot.session.id, (next) => {
      setSnapshot(next);
    });
  }, [snapshot?.session?.id]);

  if (!snapshot?.session || !savedJoin) {
    return (
      <div className="dd-loading-screen">
        <p>Connecting to your Debug Detectives session...</p>
      </div>
    );
  }

  const team = snapshot.teams.find((t) => t.id === savedJoin.teamId);
  if (!team) {
    return (
      <div className="dd-loading-screen">
        <p>Team session expired.</p>
        <button type="button" className="dd-btn dd-btn-primary" onClick={() => navigate("/")}>
          Return to Lobby
        </button>
      </div>
    );
  }

  const members = snapshot.members.filter((m) => m.team_id === team.id);
  const roundEvents = snapshot.events.filter(
    (e) => e.team_id === team.id && e.round_number === activeRound,
  );
  const currentRoundConfig = tier.rounds.find((r) => r.roundNumber === activeRound) ?? tier.rounds[0];

  function handleNextRound() {
    if (activeRound < tier.rounds.length) {
      setActiveRound(activeRound + 1);
      setShowSummary(false);
    } else {
      setShowSummary(true);
    }
  }

  function handleLeaveTeam() {
    localStorage.removeItem(ACTIVE_JOIN_KEY);
    navigate("/");
  }

  return (
    <div className="dd-play-shell">
      <TopBar
        tier={tier}
        session={snapshot.session}
        team={team}
        activeRound={activeRound}
        onSelectRound={(r) => {
          setActiveRound(r);
          setShowSummary(false);
        }}
        onLeaveTeam={handleLeaveTeam}
      />

      {snapshot.session.status === "waiting" && (
        <div className="dd-session-banner">
          Facilitator hasn&apos;t started the global timer yet — feel free to inspect the case with your team!
        </div>
      )}

      {snapshot.session.status === "ended" && (
        <div className="dd-session-banner is-ended">
          Session ended by facilitator! Final team score: <strong>{team.score} pts</strong>
        </div>
      )}

      {showSummary ? (
        <main className="dd-summary-screen">
          <div className="dd-summary-card">
            <div className="dd-stamp">ALL CASES CLOSED</div>
            <h1>Great detective work, {team.name}!</h1>
            <p className="dd-summary-score">
              Final Score: <strong className="dd-tabular">{team.score}</strong> / 1,000 pts
            </p>
            <p>
              Completed {team.completed_rounds.length} of {tier.rounds.length} cases · Hints used:{" "}
              {team.hints_used}
            </p>
            <button
              type="button"
              className="dd-btn dd-btn-secondary"
              onClick={() => setShowSummary(false)}
            >
              Review Cases
            </button>
          </div>
        </main>
      ) : currentRoundConfig.kind === "spot" ? (
        <SpotWorkspace
          round={currentRoundConfig}
          team={team}
          members={members}
          roundEvents={roundEvents}
          actorName={savedJoin.displayName}
          backend={backend}
          onNextRound={handleNextRound}
        />
      ) : (
        <DebugWorkspace
          round={currentRoundConfig}
          team={team}
          members={members}
          roundEvents={roundEvents}
          actorName={savedJoin.displayName}
          backend={backend}
          totalRounds={tier.rounds.length}
          onNextRound={handleNextRound}
        />
      )}
    </div>
  );
}
