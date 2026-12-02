import { useEffect, useMemo, useState } from "react";
import { SCORING, computeDebugFixPoints, computeRoundScore } from "../scoring";
import { buildPreviewSrcDoc } from "../sandbox/iframeHtml";
import { runChecksInSandbox, type CheckRunResult } from "../sandbox/checkRunner";
import type {
  CodeBundle,
  DebugRoundConfig,
  GameBackend,
  RoundEvent,
  Team,
  TeamMember,
} from "../types";
import { ActivityDrawer } from "./ActivityDrawer";
import { CodeEditor } from "./CodeEditor";

interface DebugWorkspaceProps {
  round: DebugRoundConfig;
  team: Team;
  members: TeamMember[];
  roundEvents: RoundEvent[];
  actorName: string;
  backend: GameBackend;
  totalRounds: number;
  onNextRound: () => void;
}

export function DebugWorkspace({
  round,
  team,
  members,
  roundEvents,
  actorName,
  backend,
  totalRounds,
  onNextRound,
}: DebugWorkspaceProps) {
  const [code, setCode] = useState<CodeBundle>(() => ({ ...round.starterCode }));
  const [debouncedCode, setDebouncedCode] = useState<CodeBundle>(() => ({ ...round.starterCode }));
  const [mobileView, setMobileView] = useState<"code" | "preview">("code");
  const [checkResults, setCheckResults] = useState<CheckRunResult[] | null>(null);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [runningChecks, setRunningChecks] = useState(false);
  const [stepFeedback, setStepFeedback] = useState<string | null>(null);

  useEffect(() => {
    setCode({ ...round.starterCode });
    setDebouncedCode({ ...round.starterCode });
    setCheckResults(null);
    setRuntimeError(null);
    setStepFeedback(null);
  }, [round.roundNumber, round.starterCode]);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedCode(code), 240);
    return () => window.clearTimeout(id);
  }, [code]);

  const previewSrcDoc = useMemo(() => buildPreviewSrcDoc(debouncedCode, false), [debouncedCode]);

  const spotCleared = roundEvents.some((e) => e.event_type === "checkpoint_spot");
  const cluesCleared = roundEvents.some((e) => e.event_type === "checkpoint_clues");
  const guessCleared = roundEvents.some((e) => e.event_type === "checkpoint_guess");
  const fixPassed =
    team.completed_rounds.includes(round.roundNumber) ||
    roundEvents.some((e) => e.event_type === "fix_passed");

  const unlockedHints = new Set<number>(
    roundEvents
      .filter((e) => e.event_type === "hint_used" && typeof e.payload?.level === "number")
      .map((e) => e.payload.level as number),
  );

  const activeStep = !spotCleared ? 1 : !cluesCleared ? 2 : !guessCleared ? 3 : !fixPassed ? 4 : 5;
  const roundScore = computeRoundScore(roundEvents, round.roundNumber);

  async function answerCheckpoint(
    stepKey: "spot" | "clues" | "guess",
    chosenId: string,
  ) {
    const question = round.checkpoints[stepKey];
    if (chosenId !== question.correctOptionId) {
      setStepFeedback("Not quite — double-check the preview or unlock this step's hint.");
      return;
    }
    setStepFeedback(null);

    const pointsMap = {
      spot: SCORING.DEBUG_CHECKPOINT_SPOT,
      clues: SCORING.DEBUG_CHECKPOINT_CLUES,
      guess: SCORING.DEBUG_CHECKPOINT_GUESS,
    };
    const typeMap = {
      spot: "checkpoint_spot",
      clues: "checkpoint_clues",
      guess: "checkpoint_guess",
    } as const;

    await backend.recordTeamEvent({
      teamId: team.id,
      roundNumber: round.roundNumber,
      eventKey: `checkpoint:${stepKey}`,
      eventType: typeMap[stepKey],
      actorName,
      pointsDelta: pointsMap[stepKey],
      payload: { label: stepKey },
    });
  }

  async function unlockHint(level: 1 | 2 | 3) {
    if (unlockedHints.has(level)) return;
    const hint = round.hints.find((h) => h.level === level);
    if (!hint) return;
    await backend.recordTeamEvent({
      teamId: team.id,
      roundNumber: round.roundNumber,
      eventKey: `hint:${level}`,
      eventType: "hint_used",
      actorName,
      pointsDelta: -hint.cost,
      isHint: true,
      payload: { level, label: hint.label },
    });
  }

  async function handleRunChecks(submitFix: boolean) {
    setRunningChecks(true);
    setStepFeedback(null);
    const { results, runtimeError: err } = await runChecksInSandbox(code, round.checks);
    setCheckResults(results);
    setRuntimeError(err);
    setRunningChecks(false);

    if (!submitFix || fixPassed) return;

    const allPassed = results.length > 0 && results.every((r) => r.passed) && !err;
    if (allPassed) {
      const { fixPoints, smallChangeBonus, changedLines } = computeDebugFixPoints(
        roundEvents,
        round.starterCode,
        code,
        round.maxSmallChangeLines,
      );
      const willFinishAll =
        new Set([...team.completed_rounds, round.roundNumber]).size >= totalRounds;

      await backend.recordTeamEvent({
        teamId: team.id,
        roundNumber: round.roundNumber,
        eventKey: "fix:passed",
        eventType: "fix_passed",
        actorName,
        pointsDelta: fixPoints + smallChangeBonus,
        markRoundComplete: true,
        allDone: willFinishAll,
        payload: {
          changedLines,
          smallChangeBonus,
          label: `Case #0${round.roundNumber} fix`,
        },
      });
      setStepFeedback(
        `All checks passed! Earned +${fixPoints} pts` +
          (smallChangeBonus > 0
            ? ` + ${smallChangeBonus} small-change bonus (${changedLines} lines changed)!`
            : `!`),
      );
    } else {
      await backend.recordTeamEvent({
        teamId: team.id,
        roundNumber: round.roundNumber,
        eventKey: `fix:failed:${Date.now()}:${Math.random().toString(36).slice(2, 5)}`,
        eventType: "fix_failed",
        actorName,
        pointsDelta: 0,
        payload: { label: "Failed fix submission" },
      });
      setStepFeedback(
        `Some checks failed (−${SCORING.DEBUG_FAIL_SUBMIT_PENALTY} off this round's fix max). Inspect the failed checks on the right and try again!`,
      );
    }
  }

  return (
    <div className="dd-debug-layout">
      <aside className="dd-case-rail">
        <div className="dd-case-rail-head">
          <span className="dd-case-tag">Case #0{round.roundNumber} · Guided Debug</span>
          <h2 className="dd-stage-title">{round.title}</h2>
          <p className="dd-stage-sub">{round.brief}</p>
          <div className="dd-echo-note">
            Echoes: <strong>{round.echoesCategory}</strong> · Round Score:{" "}
            <strong className="dd-tabular">{roundScore} pts</strong>
          </div>
        </div>

        {fixPassed && (
          <div className="dd-case-closed-card">
            <div className="dd-stamp">CASE CLOSED</div>
            <p>Team fix verified! All behavioral and regression checks passed.</p>
            <button type="button" className="dd-btn dd-btn-primary" onClick={onNextRound}>
              {round.roundNumber < totalRounds ? "Next Case →" : "View Final Score →"}
            </button>
          </div>
        )}

        <ol className="dd-stepper">
          {(
            [
              { step: 1 as const, key: "spot" as const, title: "1. Spot the Symptom", pts: SCORING.DEBUG_CHECKPOINT_SPOT, done: spotCleared },
              { step: 2 as const, key: "clues" as const, title: "2. Look for Clues", pts: SCORING.DEBUG_CHECKPOINT_CLUES, done: cluesCleared },
              { step: 3 as const, key: "guess" as const, title: "3. Make a Guess", pts: SCORING.DEBUG_CHECKPOINT_GUESS, done: guessCleared },
            ] as const
          ).map((item) => {
            const isOpen = activeStep === item.step;
            const q = round.checkpoints[item.key];
            const hint = round.hints[item.step - 1];
            const hintOpen = unlockedHints.has(item.step);
            return (
              <li key={item.key} className={`dd-step-card ${item.done ? "is-done" : ""} ${isOpen ? "is-open" : ""}`}>
                <div className="dd-step-head">
                  <strong>{item.title}</strong>
                  <span className="dd-step-pts">{item.done ? `✓ +${item.pts}` : `+${item.pts} pts`}</span>
                </div>
                {isOpen && !item.done && (
                  <div className="dd-step-body">
                    <p className="dd-step-prompt">{q.prompt}</p>
                    <div className="dd-option-list">
                      {q.options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className="dd-option-btn"
                          onClick={() => void answerCheckpoint(item.key, opt.id)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {hintOpen ? (
                      <div className="dd-hint-box">
                        <strong>Hint {hint.level}:</strong> {hint.text}
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="dd-btn dd-btn-ghost dd-btn-sm"
                        onClick={() => void unlockHint(hint.level)}
                      >
                        Unlock {hint.label} (−{hint.cost} pts)
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}

          <li className={`dd-step-card ${checkResults?.every((r) => r.passed) ? "is-done" : ""} ${activeStep === 4 ? "is-open" : ""}`}>
            <div className="dd-step-head">
              <strong>4. Test in Sandbox</strong>
              <span className="dd-step-pts">Free runs</span>
            </div>
            <p className="dd-step-note">
              Interact with the live preview or click <strong>Run Checks</strong> anytime without penalty.
            </p>
          </li>

          <li className={`dd-step-card ${fixPassed ? "is-done" : ""} ${activeStep >= 4 ? "is-open" : ""}`}>
            <div className="dd-step-head">
              <strong>5. Fix & Submit</strong>
              <span className="dd-step-pts">{fixPassed ? "✓ Verified" : "+200 (+30 bonus)"}</span>
            </div>
            <p className="dd-step-note">
              Edit HTML/CSS/JS in the editor, then click <strong>Submit Fix</strong>. Fixes changing ≤{round.maxSmallChangeLines} lines earn a +{SCORING.DEBUG_SMALL_CHANGE_BONUS} bonus!
            </p>
          </li>
        </ol>

        {stepFeedback && (
          <div className={`dd-alert ${fixPassed ? "is-good" : "is-warn"}`}>{stepFeedback}</div>
        )}

        <ActivityDrawer events={roundEvents} members={members} />
      </aside>

      <section className="dd-work-area">
        <div className="dd-mobile-tabs">
          <button
            type="button"
            className={`dd-switch-btn ${mobileView === "code" ? "is-active" : ""}`}
            onClick={() => setMobileView("code")}
          >
            Code Editor
          </button>
          <button
            type="button"
            className={`dd-switch-btn ${mobileView === "preview" ? "is-active" : ""}`}
            onClick={() => setMobileView("preview")}
          >
            Preview & Checks
          </button>
        </div>

        <div className={`dd-split-panes show-${mobileView}`}>
          <div className="dd-pane-editor">
            <CodeEditor
              code={code}
              onChange={setCode}
              onReset={() => setCode({ ...round.starterCode })}
            />
          </div>

          <div className="dd-pane-preview">
            <div className="dd-preview-box">
              <div className="dd-preview-bar">
                <span>Live Sandboxed Preview</span>
                <div className="dd-check-actions">
                  <button
                    type="button"
                    className="dd-btn dd-btn-secondary dd-btn-sm"
                    disabled={runningChecks}
                    onClick={() => void handleRunChecks(false)}
                  >
                    {runningChecks ? "Running..." : "Run Checks"}
                  </button>
                  <button
                    type="button"
                    className="dd-btn dd-btn-primary dd-btn-sm"
                    disabled={runningChecks || fixPassed}
                    onClick={() => void handleRunChecks(true)}
                  >
                    {fixPassed ? "Submitted ✓" : "Submit Fix"}
                  </button>
                </div>
              </div>
              <iframe
                className="dd-debug-iframe"
                title={`Case ${round.roundNumber} live preview`}
                sandbox="allow-scripts"
                srcDoc={previewSrcDoc}
              />
            </div>

            <div className="dd-checks-panel">
              <h4>Behavior & Regression Checks</h4>
              {runtimeError && (
                <div className="dd-alert is-warn">Script error: {runtimeError}</div>
              )}
              {!checkResults ? (
                <p className="dd-muted-note">
                  Click <strong>Run Checks</strong> to test your current code against hidden behavioral assertions.
                </p>
              ) : (
                <ul className="dd-check-list">
                  {checkResults.map((res) => (
                    <li key={res.id} className={`dd-check-row ${res.passed ? "is-pass" : "is-fail"}`}>
                      <span className="dd-check-icon">{res.passed ? "✓" : "✕"}</span>
                      <div>
                        <div className="dd-check-label">
                          {res.label}
                          {res.isRegression && <span className="dd-mini-pill">Regression guard</span>}
                        </div>
                        <small className="dd-check-detail">{res.detail}</small>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
