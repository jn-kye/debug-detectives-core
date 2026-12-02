import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { backend, isDemoMode } from "../backend";
import type { GameSnapshot, TierPackConfig } from "../types";

export const ACTIVE_JOIN_KEY = "debug-detectives-active-join-v1";

export interface SavedJoin {
  sessionCode: string;
  teamId: string;
  slotNumber: number;
  displayName: string;
}

interface LobbyPageProps {
  tier: TierPackConfig;
}

export function LobbyPage({ tier }: LobbyPageProps) {
  const navigate = useNavigate();
  const [sessionCode, setSessionCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [customTeamNames, setCustomTeamNames] = useState<Record<number, string>>({});
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-reconnect if saved join exists and matches an active session
  useEffect(() => {
    const raw = localStorage.getItem(ACTIVE_JOIN_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as SavedJoin;
      if (saved.sessionCode) {
        setSessionCode(saved.sessionCode);
        setDisplayName(saved.displayName || "");
        void loadSession(saved.sessionCode);
      }
    } catch {
      localStorage.removeItem(ACTIVE_JOIN_KEY);
    }
  }, []);

  useEffect(() => {
    if (!snapshot?.session) return;
    return backend.subscribeToSession(snapshot.session.id, (next) => {
      setSnapshot(next);
    });
  }, [snapshot?.session?.id]);

  async function loadSession(codeToFind: string) {
    const clean = codeToFind.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const found = await backend.fetchSessionByCode(clean);
      if (!found || !found.session) {
        setSnapshot(null);
        setError(`No session found with code "${clean}". Ask your facilitator or open /host.`);
      } else {
        setSnapshot(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to look up session.");
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickDemo() {
    setLoading(true);
    setError(null);
    try {
      const existing = await backend.fetchLatestSession(tier.tierId);
      const session =
        existing?.session ??
        (await backend.createSession(tier.tierId, `${tier.tierName} Demo Workshop`, tier.defaultDurationMinutes));
      setSessionCode(session.code);
      if (!displayName.trim()) setDisplayName("Alex");
      await loadSession(session.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start demo session.");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinSlot(slotNumber: number) {
    if (!snapshot?.session) return;
    const cleanName = displayName.trim();
    if (!cleanName) {
      setError("Enter your display name first before claiming a team slot.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await backend.joinTeamSlot(
        snapshot.session.code,
        slotNumber,
        cleanName,
        customTeamNames[slotNumber],
      );
      const saved: SavedJoin = {
        sessionCode: result.session.code,
        teamId: result.team.id,
        slotNumber: result.team.slot_number,
        displayName: result.member.display_name,
      };
      localStorage.setItem(ACTIVE_JOIN_KEY, JSON.stringify(saved));
      navigate("/play");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join team.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="dd-shell">
      <header className="dd-lobby-header">
        <div className="dd-brand-row">
          <span className="dd-brand-badge">DD</span>
          <div>
            <div className="dd-brand-title">Debug Detectives 2.0</div>
            <div className="dd-topbar-sub">
              Tier {tier.tierNumber} · {tier.tierName} ({tier.audienceLabel})
            </div>
          </div>
        </div>
        <div className="dd-lobby-links">
          <span className="dd-mode-badge">{backend.modeLabel}</span>
          <Link to="/host" className="dd-btn dd-btn-ghost dd-btn-sm">
            Facilitator /host
          </Link>
        </div>
      </header>

      <main className="dd-lobby-main">
        <section className="dd-hero-card">
          <span className="dd-case-tag">Workshop Lobby · 5 Rounds · 1,000 Points</span>
          <h1>{tier.tierName}</h1>
          <p>{tier.description}</p>

          <form
            className="dd-join-form"
            onSubmit={(e) => {
              e.preventDefault();
              void loadSession(sessionCode);
            }}
          >
            <div className="dd-field">
              <label htmlFor="sessionCodeInput">Session Code</label>
              <input
                id="sessionCodeInput"
                type="text"
                placeholder="e.g. BOBA-4821"
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value.toUpperCase())}
              />
            </div>

            <div className="dd-field">
              <label htmlFor="displayNameInput">Your Name</label>
              <input
                id="displayNameInput"
                type="text"
                placeholder="e.g. Jamie"
                maxLength={24}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <button type="submit" className="dd-btn dd-btn-primary" disabled={loading}>
              {loading ? "Loading..." : "Find Session"}
            </button>
          </form>

          {isDemoMode && !snapshot?.session && (
            <div className="dd-demo-banner">
              <span>Testing locally without Supabase?</span>
              <button type="button" className="dd-btn dd-btn-secondary dd-btn-sm" onClick={() => void handleQuickDemo()}>
                Start / Load Quick Demo Session
              </button>
            </div>
          )}

          {error && <div className="dd-alert is-warn">{error}</div>}
        </section>

        {snapshot?.session && (
          <section className="dd-slots-section">
            <div className="dd-slots-header">
              <div>
                <h2>{snapshot.session.title}</h2>
                <p>
                  Code <strong>{snapshot.session.code}</strong> · Pick your Zoom breakout team slot (up to 5 members per team)
                </p>
              </div>
              <span className="dd-tier-pill">Status: {snapshot.session.status}</span>
            </div>

            <div className="dd-team-grid">
              {snapshot.teams.map((team) => {
                const members = snapshot.members.filter((m) => m.team_id === team.id);
                const isFull = members.length >= 5;
                const canRename = members.length === 0;
                return (
                  <article key={team.id} className="dd-team-card">
                    <div className="dd-team-card-head">
                      <div>
                        <span className="dd-slot-label">Slot {team.slot_number}</span>
                        <h3>{team.name}</h3>
                      </div>
                      <span className={`dd-capacity ${isFull ? "is-full" : ""}`}>
                        {members.length}/5
                      </span>
                    </div>

                    <div className="dd-member-row">
                      {members.length === 0 ? (
                        <span className="dd-muted-note">Empty slot — claim for your room</span>
                      ) : (
                        members.map((m) => (
                          <span key={m.id} className="dd-member-pill">
                            {m.display_name}
                          </span>
                        ))
                      )}
                    </div>

                    {canRename && (
                      <input
                        type="text"
                        className="dd-rename-input"
                        placeholder="Optional team name..."
                        maxLength={28}
                        value={customTeamNames[team.slot_number] ?? ""}
                        onChange={(e) =>
                          setCustomTeamNames((prev) => ({
                            ...prev,
                            [team.slot_number]: e.target.value,
                          }))
                        }
                      />
                    )}

                    <button
                      type="button"
                      className="dd-btn dd-btn-primary dd-btn-full"
                      disabled={isFull || loading}
                      onClick={() => void handleJoinSlot(team.slot_number)}
                    >
                      {isFull ? "Team Full" : `Join Slot ${team.slot_number}`}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
