import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  GameBackend,
  GameSnapshot,
  JoinTeamResult,
  RecordEventInput,
  RoundEvent,
  Session,
  SessionStatus,
  Team,
  TeamMember,
} from "../types";

const TOKEN_KEY = "debug-detectives-client-token";

function generateCode(tierId: string): string {
  const prefix = tierId.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5) || "LIVE";
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${suffix}`;
}

export function createSupabaseBackend(url: string, anonKey: string): GameBackend {
  const supabase: SupabaseClient = createClient(url, anonKey);

  async function loadSnapshot(session: Session): Promise<GameSnapshot> {
    const { data: teamsData, error: teamsErr } = await supabase
      .from("teams")
      .select("*")
      .eq("session_id", session.id)
      .order("slot_number", { ascending: true });
    if (teamsErr) throw teamsErr;

    const teams = (teamsData ?? []) as Team[];
    const teamIds = teams.map((t) => t.id);

    if (teamIds.length === 0) {
      return { session, teams: [], members: [], events: [] };
    }

    const [membersRes, eventsRes] = await Promise.all([
      supabase.from("team_members").select("*").in("team_id", teamIds),
      supabase.from("round_events").select("*").in("team_id", teamIds).order("created_at", { ascending: true }),
    ]);

    if (membersRes.error) throw membersRes.error;
    if (eventsRes.error) throw eventsRes.error;

    return {
      session,
      teams,
      members: (membersRes.data ?? []) as TeamMember[],
      events: (eventsRes.data ?? []) as RoundEvent[],
    };
  }

  return {
    modeLabel: "Supabase Realtime Live Mode",

    getClientToken(): string {
      let token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        token = crypto.randomUUID();
        localStorage.setItem(TOKEN_KEY, token);
      }
      return token;
    },

    async createSession(tierId: string, title: string, durationMinutes: number): Promise<Session> {
      const durationSeconds = Math.max(60, Math.round(durationMinutes * 60));
      const { data, error } = await supabase.rpc("create_session", {
        p_code: generateCode(tierId),
        p_tier_id: tierId,
        p_title: title.trim() || "Debug Detectives Live Workshop",
        p_duration_seconds: durationSeconds,
      });
      if (error) throw error;
      return data as Session;
    },

    async fetchSessionByCode(code: string): Promise<GameSnapshot | null> {
      const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .eq("code", code.trim().toUpperCase())
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return loadSnapshot(data as Session);
    },

    async fetchLatestSession(tierId: string): Promise<GameSnapshot | null> {
      const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .eq("tier_id", tierId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return loadSnapshot(data as Session);
    },

    async joinTeamSlot(
      sessionCode: string,
      slotNumber: number,
      displayName: string,
      customTeamName?: string,
    ): Promise<JoinTeamResult> {
      const { data, error } = await supabase.rpc("join_team_slot", {
        p_session_code: sessionCode.trim().toUpperCase(),
        p_slot_number: slotNumber,
        p_client_token: this.getClientToken(),
        p_display_name: displayName.trim(),
        p_custom_team_name: customTeamName?.trim() || null,
      });
      if (error) throw error;
      return data as JoinTeamResult;
    },

    async recordTeamEvent(input: RecordEventInput): Promise<{ applied: boolean; team: Team }> {
      const { data, error } = await supabase.rpc("record_team_event", {
        p_team_id: input.teamId,
        p_round_number: input.roundNumber,
        p_event_key: input.eventKey,
        p_event_type: input.eventType,
        p_actor_name: input.actorName,
        p_points_delta: input.pointsDelta,
        p_payload: input.payload ?? {},
        p_mark_round_complete: Boolean(input.markRoundComplete),
        p_is_hint: Boolean(input.isHint),
        p_all_done: Boolean(input.allDone),
      });
      if (error) throw error;
      return data as { applied: boolean; team: Team };
    },

    async updateSessionTimer(
      sessionId: string,
      status: SessionStatus,
      remainingSeconds: number,
    ): Promise<Session> {
      const { data, error } = await supabase.rpc("update_session_timer", {
        p_session_id: sessionId,
        p_status: status,
        p_remaining_seconds: remainingSeconds,
      });
      if (error) throw error;
      return data as Session;
    },

    subscribeToSession(sessionId: string, onChange: (snapshot: GameSnapshot) => void): () => void {
      const refresh = async () => {
        const { data } = await supabase.from("sessions").select("*").eq("id", sessionId).maybeSingle();
        if (data) {
          const snapshot = await loadSnapshot(data as Session);
          onChange(snapshot);
        }
      };

      const channel = supabase
        .channel(`dd-session-${sessionId}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "sessions" }, refresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "teams" }, refresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "team_members" }, refresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "round_events" }, refresh)
        .subscribe();

      return () => {
        void supabase.removeChannel(channel);
      };
    },
  };
}
