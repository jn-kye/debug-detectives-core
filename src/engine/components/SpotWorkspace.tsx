import { useEffect, useMemo, useRef, useState } from "react";
import { SCORING, computeRoundScore } from "../scoring";
import { buildPreviewSrcDoc } from "../sandbox/iframeHtml";
import { matchSpotTarget, type ElementDescriptor } from "../sandbox/targetMatcher";
import type {
  GameBackend,
  RoundEvent,
  SpotRoundConfig,
  Team,
  TeamMember,
} from "../types";
import { ActivityDrawer } from "./ActivityDrawer";

interface SpotWorkspaceProps {
  round: SpotRoundConfig;
  team: Team;
  members: TeamMember[];
  roundEvents: RoundEvent[];
  actorName: string;
  backend: GameBackend;
  onNextRound: () => void;
}

interface PendingClick {
  chain: ElementDescriptor[];
  label: string;
}

export function SpotWorkspace({
  round,
  team,
  members,
  roundEvents,
  actorName,
  backend,
  onNextRound,
}: SpotWorkspaceProps) {
  const [spotMode, setSpotMode] = useState<boolean>(round.defaultInteraction === "spot");
  const [pendingClick, setPendingClick] = useState<PendingClick | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "good" | "warn"; text: string } | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setSpotMode(round.defaultInteraction === "spot");
    setPendingClick(null);
    setFeedback(null);
  }, [round.roundNumber, round.defaultInteraction]);

  const srcDoc = useMemo(
    () => buildPreviewSrcDoc(round.starterCode, round.defaultInteraction === "spot"),
    [round.roundNumber, round.starterCode, round.defaultInteraction],
  );

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: "dd-set-spot-mode", enabled: spotMode },
      "*",
    );
  }, [spotMode]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as
        | { type?: string; chain?: ElementDescriptor[]; label?: string }
        | undefined;
      if (data?.type === "dd-spot-click" && Array.isArray(data.chain)) {
        setPendingClick({ chain: data.chain, label: data.label || "Element" });
        setFeedback(null);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const foundBugIds = useMemo(() => {
    const ids = new Set<string>();
    for (const ev of roundEvents) {
      if (ev.event_type === "spot_found" && typeof ev.payload?.bugId === "string") {
        ids.add(ev.payload.bugId);
      }
    }
    return ids;
  }, [roundEvents]);

  const isComplete =
    team.completed_rounds.includes(round.roundNumber) || foundBugIds.size >= round.bugs.length;
  const roundScore = computeRoundScore(roundEvents, round.roundNumber);

  async function handleChooseCategory(category: string) {
    if (!pendingClick || isComplete) return;

    const matched = matchSpotTarget(pendingClick.chain, round.bugs);
    setPendingClick(null);

    if (matched && matched.category === category) {
      if (foundBugIds.has(matched.id)) {
        setFeedback({ kind: "good", text: `"${matched.label}" was already spotted by your team.` });
        return;
      }
      const willComplete = foundBugIds.size + 1 >= round.bugs.length;
      const res = await backend.recordTeamEvent({
        teamId: team.id,
        roundNumber: round.roundNumber,
        eventKey: `spot:${matched.id}`,
        eventType: "spot_found",
        actorName,
        pointsDelta: SCORING.SPOT_BUG_POINTS,
        payload: { bugId: matched.id, label: matched.label, category },
        markRoundComplete: willComplete,
      });

      if (res.applied) {
        setFeedback({
          kind: "good",
          text: `Spotted "${matched.label}" (+${SCORING.SPOT_BUG_POINTS} pts)!`,
        });
      } else {
        setFeedback({ kind: "good", text: `A teammate just spotted "${matched.label}"!` });
      }
      return;
    }

    const penalty = Math.max(-roundScore, SCORING.SPOT_MISS_PENALTY);
    await backend.recordTeamEvent({
      teamId: team.id,
      roundNumber: round.roundNumber,
      eventKey: `miss:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`,
      eventType: "spot_miss",
      actorName,
      pointsDelta: penalty,
      payload: { label: pendingClick.label, category },
    });
    setFeedback({
      kind: "warn",
      text: matched
        ? `Right area, wrong category! Try another category (${penalty} pts).`
        : `No planted bug on "${pendingClick.label}" (${penalty} pts).`,
    });
  }

  return (
    <div className="dd-spot-layout">
      <section className="dd-preview-stage">
        <div className="dd-stage-toolbar">
          <div>
            <span className="dd-case-tag">Case #0{round.roundNumber} · Spot Round</span>
            <h2 className="dd-stage-title">{round.title}</h2>
            <p className="dd-stage-sub">{round.brief}</p>
          </div>

          <div className="dd-mode-switch" role="group" aria-label="Preview interaction mode">
            <button
              type="button"
              className={`dd-switch-btn ${!spotMode ? "is-active" : ""}`}
              onClick={() => {
                setSpotMode(false);
                setPendingClick(null);
              }}
            >
              Test App
            </button>
            <button
              type="button"
              className={`dd-switch-btn ${spotMode ? "is-active" : ""}`}
              onClick={() => setSpotMode(true)}
            >
              Spot Bug 🔍
            </button>
          </div>
        </div>

        <div className={`dd-iframe-frame ${spotMode ? "is-spotting" : ""}`}>
          <iframe
            ref={iframeRef}
            title={`Case ${round.roundNumber} preview`}
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            onLoad={() => {
              iframeRef.current?.contentWindow?.postMessage(
                { type: "dd-set-spot-mode", enabled: spotMode },
                "*",
              );
            }}
          />
        </div>
      </section>

      <aside className="dd-side-panel">
        {isComplete && (
          <div className="dd-case-closed-card">
            <div className="dd-stamp">CASE CLOSED</div>
            <p>All {round.bugs.length} bugs spotted in Case #0{round.roundNumber}.</p>
            <button type="button" className="dd-btn dd-btn-primary" onClick={onNextRound}>
              Next Case →
            </button>
          </div>
        )}

        {pendingClick && !isComplete && (
          <div className="dd-picker-card">
            <div className="dd-picker-header">
              <strong>Element pinned: "{pendingClick.label}"</strong>
              <button
                type="button"
                className="dd-btn dd-btn-ghost dd-btn-sm"
                onClick={() => setPendingClick(null)}
              >
                Cancel
              </button>
            </div>
            <p className="dd-picker-prompt">Which bug category does this match?</p>
            <div className="dd-category-grid">
              {round.categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className="dd-cat-btn"
                  onClick={() => void handleChooseCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}

        {feedback && (
          <div className={`dd-alert ${feedback.kind === "good" ? "is-good" : "is-warn"}`}>
            {feedback.text}
          </div>
        )}

        <div className="dd-checklist-card">
          <div className="dd-checklist-head">
            <h3>Spot Checklist</h3>
            <span className="dd-tabular">
              {foundBugIds.size} / {round.bugs.length} found · {roundScore} pts
            </span>
          </div>

          <ul className="dd-bug-list">
            {round.bugs.map((bug, idx) => {
              const found = foundBugIds.has(bug.id);
              return (
                <li key={bug.id} className={`dd-bug-item ${found ? "is-found" : ""}`}>
                  <span className="dd-bug-check">{found ? "✓" : idx + 1}</span>
                  <div>
                    <div className="dd-bug-title">
                      {found ? bug.label : `Hidden Bug #${idx + 1}`}
                    </div>
                    <div className="dd-bug-meta">
                      {found ? (
                        <>
                          <span className="dd-mini-pill">{bug.category}</span> {bug.explanation}
                        </>
                      ) : (
                        "Switch to Spot Bug 🔍 and click the broken element."
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <ActivityDrawer events={roundEvents} members={members} />
      </aside>
    </div>
  );
}
