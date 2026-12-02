import { useState } from "react";
import type { RoundEvent, TeamMember } from "../types";

interface ActivityDrawerProps {
  events: RoundEvent[];
  members: TeamMember[];
}

function formatEventLine(event: RoundEvent): string {
  const label = typeof event.payload?.label === "string" ? event.payload.label : "";
  switch (event.event_type) {
    case "spot_found":
      return `${event.actor_name} spotted "${label}" (+${event.points_delta})`;
    case "spot_miss":
      return `${event.actor_name} missed a spot click (${event.points_delta})`;
    case "spot_round_done":
      return `Case #0${event.round_number} closed by ${event.actor_name}!`;
    case "checkpoint_spot":
    case "checkpoint_clues":
    case "checkpoint_guess":
      return `${event.actor_name} cleared a detective step (+${event.points_delta})`;
    case "hint_used":
      return `${event.actor_name} unlocked ${label || "a hint"} (${event.points_delta})`;
    case "fix_failed":
      return `${event.actor_name} ran checks — not quite yet (${event.points_delta})`;
    case "fix_passed":
      return `${event.actor_name} solved Case #0${event.round_number}! (+${event.points_delta})`;
    default:
      return `${event.actor_name} updated round ${event.round_number}`;
  }
}

export function ActivityDrawer({ events, members }: ActivityDrawerProps) {
  const [open, setOpen] = useState(false);
  const recent = [...events].reverse().slice(0, 12);

  return (
    <div className="dd-activity-wrap">
      <button
        type="button"
        className="dd-activity-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span>
          Team Activity ({members.length}/5 online)
        </span>
        <span>{open ? "Hide" : "Show"}</span>
      </button>

      {open && (
        <div className="dd-activity-body">
          <div className="dd-member-row">
            {members.map((m) => (
              <span key={m.id} className="dd-member-pill">
                {m.display_name}
              </span>
            ))}
          </div>
          {recent.length === 0 ? (
            <p className="dd-muted-note">No team actions yet — start spotting or debugging!</p>
          ) : (
            <ul className="dd-activity-list">
              {recent.map((ev) => (
                <li key={ev.id}>
                  <span>{formatEventLine(ev)}</span>
                  <small>R{ev.round_number}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
