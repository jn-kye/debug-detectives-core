export interface CodeBundle {
  html: string;
  css: string;
  js: string;
}

export interface SpotTarget {
  id: string;
  label: string;
  category: string;
  selectorHints: string[];
  textIncludes?: string;
  explanation: string;
}

export interface SpotRoundConfig {
  roundNumber: 1 | 2 | 3;
  kind: "spot";
  title: string;
  subtitle: string;
  brief: string;
  defaultInteraction: "spot" | "test";
  categories: string[];
  starterCode: CodeBundle;
  bugs: SpotTarget[];
}

export interface CheckpointOption {
  id: string;
  label: string;
}

export interface CheckpointQuestion {
  prompt: string;
  options: CheckpointOption[];
  correctOptionId: string;
}

export interface ProgressiveHint {
  level: 1 | 2 | 3;
  label: string;
  cost: number;
  text: string;
}

export interface CheckAction {
  type: "click" | "fill" | "select" | "pressKey" | "wait";
  selector?: string;
  value?: string;
  key?: string;
  ms?: number;
}

export type BehaviorAssertion =
  | { type: "text-equals"; selector: string; expected: string }
  | { type: "text-contains"; selector: string; expected: string }
  | { type: "contrast-min"; selector: string; minRatio: number }
  | { type: "no-overlap"; selectorA: string; selectorB: string }
  | { type: "box-square"; selector: string; tolerancePx?: number }
  | { type: "element-count"; selector: string; expected: number }
  | { type: "visible-count"; selector: string; expected: number }
  | { type: "has-class"; selector: string; className: string; expected: boolean };

export interface BehaviorCheck {
  id: string;
  label: string;
  isRegression?: boolean;
  actions?: CheckAction[];
  assertion: BehaviorAssertion;
}

export interface DebugRoundConfig {
  roundNumber: 4 | 5;
  kind: "debug";
  title: string;
  subtitle: string;
  brief: string;
  echoesCategory: string;
  maxSmallChangeLines: number;
  starterCode: CodeBundle;
  checkpoints: {
    spot: CheckpointQuestion;
    clues: CheckpointQuestion;
    guess: CheckpointQuestion;
  };
  hints: [ProgressiveHint, ProgressiveHint, ProgressiveHint];
  checks: BehaviorCheck[];
}

export type RoundConfig = SpotRoundConfig | DebugRoundConfig;

export interface TierPackConfig {
  tierId: string;
  tierNumber: 1 | 2 | 3;
  tierName: string;
  audienceLabel: string;
  accentColor: string;
  description: string;
  defaultDurationMinutes: number;
  rounds: [
    SpotRoundConfig,
    SpotRoundConfig,
    SpotRoundConfig,
    DebugRoundConfig,
    DebugRoundConfig,
  ];
}

export type SessionStatus = "waiting" | "running" | "paused" | "ended";

export interface Session {
  id: string;
  code: string;
  tier_id: string;
  title: string;
  status: SessionStatus;
  duration_seconds: number;
  remaining_seconds: number;
  timer_started_at: string | null;
  created_at: string;
}

export interface Team {
  id: string;
  session_id: string;
  slot_number: number;
  name: string;
  score: number;
  current_round: number;
  completed_rounds: number[];
  hints_used: number;
  finished_at: string | null;
}

export interface TeamMember {
  id: string;
  team_id: string;
  client_token: string;
  display_name: string;
  joined_at: string;
}

export interface RoundEvent {
  id: string;
  team_id: string;
  round_number: number;
  event_key: string;
  event_type:
    | "spot_found"
    | "spot_miss"
    | "spot_round_done"
    | "checkpoint_spot"
    | "checkpoint_clues"
    | "checkpoint_guess"
    | "hint_used"
    | "fix_failed"
    | "fix_passed";
  actor_name: string;
  points_delta: number;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface GameSnapshot {
  session: Session | null;
  teams: Team[];
  members: TeamMember[];
  events: RoundEvent[];
}

export interface RecordEventInput {
  teamId: string;
  roundNumber: number;
  eventKey: string;
  eventType: RoundEvent["event_type"];
  actorName: string;
  pointsDelta: number;
  payload?: Record<string, unknown>;
  markRoundComplete?: boolean;
  isHint?: boolean;
  allDone?: boolean;
}

export interface JoinTeamResult {
  session: Session;
  team: Team;
  member: TeamMember;
}

export interface GameBackend {
  modeLabel: string;
  getClientToken(): string;
  createSession(tierId: string, title: string, durationMinutes: number): Promise<Session>;
  fetchSessionByCode(code: string): Promise<GameSnapshot | null>;
  fetchLatestSession(tierId: string): Promise<GameSnapshot | null>;
  joinTeamSlot(
    sessionCode: string,
    slotNumber: number,
    displayName: string,
    customTeamName?: string,
  ): Promise<JoinTeamResult>;
  recordTeamEvent(input: RecordEventInput): Promise<{ applied: boolean; team: Team }>;
  updateSessionTimer(sessionId: string, status: SessionStatus, remainingSeconds: number): Promise<Session>;
  subscribeToSession(sessionId: string, onChange: (snapshot: GameSnapshot) => void): () => void;
}
