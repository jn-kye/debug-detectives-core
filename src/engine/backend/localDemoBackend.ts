import type {
  GameBackend,
  GameSnapshot,
  JoinTeamResult,
  RecordEventInput,
  Session,
  SessionStatus,
  Team,
  TeamMember,
} from "../types";

const STORAGE_KEY = "debug-detectives-demo-store-v1";
const TOKEN_KEY = "debug-detectives-client-token";
const CHANNEL_NAME = "debug-detectives-demo";

interface DemoStore {
  sessions: Session[];
  teams: Team[];
  members: TeamMember[];
  events: GameSnapshot["events"];
}

function readStore(): DemoStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoStore;
  } catch {
    // Fallback to empty store
  }
  return { sessions: [], teams: [], members: [], events: [] };
}

function writeStore(store: DemoStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "id-" + Math.random().toString(36).slice(2) + "-" + Date.now().toString(36);
}

function generateSessionCode(tierId: string): string {
  const prefix = tierId.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5) || "DEMO";
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${suffix}`;
}

function buildSnapshot(store: DemoStore, sessionId: string): GameSnapshot {
  const session = store.sessions.find((s) => s.id === sessionId) ?? null;
  if (!session) return { session: null, teams: [], members: [], events: [] };
  const teams = store.teams
    .filter((t) => t.session_id === sessionId)
    .sort((a, b) => a.slot_number - b.slot_number);
  const teamIds = new Set(teams.map((t) => t.id));
  const members = store.members.filter((m) => teamIds.has(m.team_id));
  const events = store.events
    .filter((e) => teamIds.has(e.team_id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  return { session, teams, members, events };
}

const listeners = new Map<string, Set<(snapshot: GameSnapshot) => void>>();
const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

function notifySession(sessionId: string): void {
  const store = readStore();
  const snapshot = buildSnapshot(store, sessionId);
  const set = listeners.get(sessionId);
  if (set) {
    set.forEach((cb) => cb(snapshot));
  }
}

if (channel) {
  channel.addEventListener("message", (event) => {
    const data = event.data as { sessionId?: string } | undefined;
    if (data?.sessionId) {
      notifySession(data.sessionId);
    }
  });
}

function broadcastChange(sessionId: string): void {
  notifySession(sessionId);
  channel?.postMessage({ sessionId });
}

export const localDemoBackend: GameBackend = {
  modeLabel: "Local Demo Mode (Multi-Tab Sync)",

  getClientToken(): string {
    let token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      token = makeUuid();
      localStorage.setItem(TOKEN_KEY, token);
    }
    return token;
  },

  async createSession(tierId: string, title: string, durationMinutes: number): Promise<Session> {
    const store = readStore();
    const durationSeconds = Math.max(60, Math.round(durationMinutes * 60));
    const session: Session = {
      id: makeUuid(),
      code: generateSessionCode(tierId),
      tier_id: tierId,
      title: title.trim() || "Debug Detectives Live Workshop",
      status: "waiting",
      duration_seconds: durationSeconds,
      remaining_seconds: durationSeconds,
      timer_started_at: null,
      created_at: new Date().toISOString(),
    };
    store.sessions.push(session);

    for (let slot = 1; slot <= 10; slot += 1) {
      store.teams.push({
        id: makeUuid(),
        session_id: session.id,
        slot_number: slot,
        name: `Team ${slot}`,
        score: 0,
        current_round: 1,
        completed_rounds: [],
        hints_used: 0,
        finished_at: null,
      });
    }

    writeStore(store);
    broadcastChange(session.id);
    return session;
  },

  async fetchSessionByCode(code: string): Promise<GameSnapshot | null> {
    const store = readStore();
    const normalized = code.trim().toUpperCase();
    const session = store.sessions.find((s) => s.code.toUpperCase() === normalized);
    if (!session) return null;
    return buildSnapshot(store, session.id);
  },

  async fetchLatestSession(tierId: string): Promise<GameSnapshot | null> {
    const store = readStore();
    const matching = store.sessions
      .filter((s) => s.tier_id === tierId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    if (matching.length === 0) return null;
    return buildSnapshot(store, matching[0].id);
  },

  async joinTeamSlot(
    sessionCode: string,
    slotNumber: number,
    displayName: string,
    customTeamName?: string,
  ): Promise<JoinTeamResult> {
    const store = readStore();
    const session = store.sessions.find((s) => s.code.toUpperCase() === sessionCode.trim().toUpperCase());
    if (!session) throw new Error("Session code not found.");

    const team = store.teams.find((t) => t.session_id === session.id && t.slot_number === slotNumber);
    if (!team) throw new Error("Team slot not found.");

    const token = this.getClientToken();
    let member = store.members.find((m) => m.team_id === team.id && m.client_token === token);
    const currentMembers = store.members.filter((m) => m.team_id === team.id);

    if (!member) {
      if (currentMembers.length >= 5) {
        throw new Error(`Team ${slotNumber} is already full (5/5 members).`);
      }
      member = {
        id: makeUuid(),
        team_id: team.id,
        client_token: token,
        display_name: displayName.trim(),
        joined_at: new Date().toISOString(),
      };
      store.members.push(member);

      if (currentMembers.length === 0 && customTeamName && customTeamName.trim().length > 0) {
        team.name = customTeamName.trim().slice(0, 28);
      }
    } else {
      member.display_name = displayName.trim();
    }

    writeStore(store);
    broadcastChange(session.id);
    return { session, team, member };
  },

  async recordTeamEvent(input: RecordEventInput): Promise<{ applied: boolean; team: Team }> {
    const store = readStore();
    const team = store.teams.find((t) => t.id === input.teamId);
    if (!team) throw new Error("Team not found.");

    const duplicate = store.events.find(
      (e) =>
        e.team_id === input.teamId &&
        e.round_number === input.roundNumber &&
        e.event_key === input.eventKey,
    );
    if (duplicate) {
      return { applied: false, team };
    }

    store.events.push({
      id: makeUuid(),
      team_id: input.teamId,
      round_number: input.roundNumber,
      event_key: input.eventKey,
      event_type: input.eventType,
      actor_name: input.actorName,
      points_delta: input.pointsDelta,
      payload: input.payload ?? {},
      created_at: new Date().toISOString(),
    });

    team.score = Math.max(0, team.score + input.pointsDelta);
    if (input.isHint) team.hints_used += 1;
    if (input.markRoundComplete && !team.completed_rounds.includes(input.roundNumber)) {
      team.completed_rounds = [...team.completed_rounds, input.roundNumber].sort((a, b) => a - b);
      if (team.current_round === input.roundNumber && input.roundNumber < 5) {
        team.current_round = input.roundNumber + 1;
      }
    }
    if (input.allDone && !team.finished_at) {
      team.finished_at = new Date().toISOString();
    }

    writeStore(store);
    broadcastChange(team.session_id);
    return { applied: true, team };
  },

  async updateSessionTimer(
    sessionId: string,
    status: SessionStatus,
    remainingSeconds: number,
  ): Promise<Session> {
    const store = readStore();
    const session = store.sessions.find((s) => s.id === sessionId);
    if (!session) throw new Error("Session not found.");

    session.status = status;
    session.remaining_seconds = Math.max(0, remainingSeconds);
    session.timer_started_at = status === "running" ? new Date().toISOString() : null;

    writeStore(store);
    broadcastChange(session.id);
    return session;
  },

  subscribeToSession(sessionId: string, onChange: (snapshot: GameSnapshot) => void): () => void {
    let set = listeners.get(sessionId);
    if (!set) {
      set = new Set();
      listeners.set(sessionId, set);
    }
    set.add(onChange);
    return () => {
      listeners.get(sessionId)?.delete(onChange);
    };
  },
};
