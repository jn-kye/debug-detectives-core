import type { CodeBundle, RoundEvent, Session } from "./types";

export const SCORING = {
  SPOT_ROUND_TOTAL: 100,
  SPOT_BUG_POINTS: 25,
  SPOT_MISS_PENALTY: -10,
  DEBUG_CHECKPOINT_SPOT: 30,
  DEBUG_CHECKPOINT_CLUES: 40,
  DEBUG_CHECKPOINT_GUESS: 50,
  DEBUG_FIX_PASS_POINTS: 200,
  DEBUG_SMALL_CHANGE_BONUS: 30,
  DEBUG_FAIL_SUBMIT_PENALTY: 15,
  MAX_TIER_SCORE: 1000,
} as const;

export function countChangedLines(starter: CodeBundle, submitted: CodeBundle): number {
  const fields: Array<keyof CodeBundle> = ["html", "css", "js"];
  let changed = 0;

  for (const key of fields) {
    const a = starter[key].trimEnd().split(/\r?\n/);
    const b = submitted[key].trimEnd().split(/\r?\n/);
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i += 1) {
      if ((a[i] ?? "").trim() !== (b[i] ?? "").trim()) {
        changed += 1;
      }
    }
  }
  return changed;
}

export function computeDebugFixPoints(
  roundEvents: RoundEvent[],
  starter: CodeBundle,
  submitted: CodeBundle,
  maxSmallChangeLines: number,
): { fixPoints: number; smallChangeBonus: number; changedLines: number } {
  const failedCount = roundEvents.filter((e) => e.event_type === "fix_failed").length;
  const fixPoints = Math.max(80, SCORING.DEBUG_FIX_PASS_POINTS - failedCount * SCORING.DEBUG_FAIL_SUBMIT_PENALTY);
  const changedLines = countChangedLines(starter, submitted);
  const smallChangeBonus =
    changedLines > 0 && changedLines <= maxSmallChangeLines ? SCORING.DEBUG_SMALL_CHANGE_BONUS : 0;

  return { fixPoints, smallChangeBonus, changedLines };
}

export function computeLiveRemainingSeconds(session: Session): number {
  if (session.status !== "running" || !session.timer_started_at) {
    return Math.max(0, session.remaining_seconds);
  }
  const elapsed = Math.floor((Date.now() - new Date(session.timer_started_at).getTime()) / 1000);
  return Math.max(0, session.remaining_seconds - elapsed);
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function computeRoundScore(events: RoundEvent[], roundNumber: number): number {
  const sum = events
    .filter((e) => e.round_number === roundNumber)
    .reduce((acc, e) => acc + e.points_delta, 0);
  return Math.max(0, sum);
}
